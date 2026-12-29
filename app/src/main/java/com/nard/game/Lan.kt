package com.nard.game

import java.io.ByteArrayOutputStream
import java.io.IOException
import java.io.InputStream
import java.net.InetSocketAddress
import java.net.ServerSocket
import java.net.Socket
import java.util.UUID
import java.util.concurrent.Callable
import java.util.concurrent.Executors
import kotlin.concurrent.thread

enum class Net { UP, DOWN, BAD_CODE, FULL, VERSION, UNREACHABLE }

/** Newline-framed TCP link. Pure JVM; callbacks arrive on background threads. */
class Lan(
    private val onLine: (String) -> Unit,
    private val onStatus: (Net) -> Unit,
    private val log: (String) -> Unit = {},
    private val newSocket: (String) -> Socket = { Socket() },
    private var port: Int = 47000,
    private val timeoutMs: Int = 7000,
    private val retryMs: Long = 1000
) {
    private val out = Executors.newSingleThreadExecutor()
    private val id = UUID.randomUUID().toString()
    @Volatile private var open = true
    @Volatile private var peer: Socket? = null
    private var peerId = ""
    private var server: ServerSocket? = null

    /** Returns the bound port; throws if it cannot listen. */
    fun host(code: String): Int {
        val srv = ServerSocket()
        srv.reuseAddress = true
        srv.bind(InetSocketAddress(port))
        server = srv
        thread {
            while (open) try {
                val s = srv.accept()
                thread { admit(s, code) }
            } catch (e: IOException) {
                if (open) { log("accept: $e"); Thread.sleep(200) }
            }
        }
        thread { heartbeat() }
        return srv.localPort
    }

    private fun admit(s: Socket, code: String) {
        try {
            s.soTimeout = timeoutMs
            val input = s.getInputStream().buffered()
            val m = JOIN.matchEntire(read(input) ?: "")
            val refusal = when {
                m == null -> "BAD_REQUEST"
                m.groupValues[1] != VERSION -> "VERSION"
                m.groupValues[2] != code -> "BAD_CODE"
                else -> null
            }
            synchronized(this) {
                val who = m?.groupValues?.get(3) ?: ""
                val reason = refusal ?: if (peer != null && peerId != who) "FULL" else null
                if (reason != null || !open) {
                    log("rejected ${s.inetAddress}: $reason")
                    write(s, "{\"type\":\"reject\",\"reason\":\"$reason\"}")
                    s.close()
                    return
                }
                val old = peer
                write(s, WELCOME)
                peer = s
                peerId = who
                old?.close()
                onStatus(Net.UP)
            }
            listen(s, input)
        } catch (e: IOException) {
            log("handshake: $e")
            s.close()
        }
    }

    /** [hosts] returns tiers of addresses, most likely first. It is re-read on every attempt. */
    fun join(code: String, hosts: () -> List<List<String>>) {
        thread { heartbeat() }
        thread {
            var failures = 0
            var joined = false
            while (open) {
                var result = Net.UNREACHABLE
                var link: Pair<Socket, InputStream>? = null
                for (tier in hosts()) {
                    val pool = Executors.newFixedThreadPool(32)
                    val found = try {
                        pool.invokeAll(tier.map { Callable { attempt(it, code) } }).map { it.get() }
                    } finally { pool.shutdown() }
                    link = found.firstNotNullOfOrNull { it.second }
                    found.map { it.first }.firstOrNull { it != Net.UNREACHABLE }?.let { result = it }
                    found.mapNotNull { it.second }.filter { it !== link }.forEach { it.first.close() }
                    if (link != null || !open) break
                }
                if (link != null) {
                    peer = link.first
                    if (!open) { link.first.close(); return@thread }
                    joined = true
                    failures = 0
                    onStatus(Net.UP)
                    listen(link.first, link.second)
                } else {
                    failures++
                    log("join attempt $failures: $result")
                    val fatal = !joined && (result == Net.BAD_CODE || result == Net.VERSION || result == Net.FULL)
                    if (fatal || failures >= if (joined) 30 else 3) {
                        if (open) onStatus(result)
                        return@thread
                    }
                }
                Thread.sleep(retryMs)
            }
        }
    }

    private fun attempt(host: String, code: String): Pair<Net, Pair<Socket, InputStream>?> {
        var s: Socket? = null
        try {
            s = newSocket(host)
            s.connect(InetSocketAddress(host, port), 800)
            s.soTimeout = timeoutMs
            write(s, "{\"type\":\"join\",\"v\":$VERSION,\"code\":\"$code\",\"id\":\"$id\"}")
            val input = s.getInputStream().buffered()
            val reply = read(input) ?: ""
            if (reply == WELCOME) return Net.UP to (s to input)
            s.close()
            val reason = Net.values().firstOrNull { reply.contains("\"${it.name}\"") }
            return (reason ?: Net.UNREACHABLE) to null
        } catch (e: Exception) {
            s?.close()
            return Net.UNREACHABLE to null
        }
    }

    private fun listen(s: Socket, input: InputStream) {
        try {
            while (open) {
                val line = read(input) ?: break
                if (line != PING) onLine(line)
            }
        } catch (e: IOException) {
            log("link: $e")
        } finally {
            s.close()
            synchronized(this) {
                if (open && peer === s) { peer = null; onStatus(Net.DOWN) }
            }
        }
    }

    private fun heartbeat() {
        while (open) {
            send(PING)
            Thread.sleep(minOf(2000L, timeoutMs / 3L))
        }
    }

    @Synchronized
    fun send(line: String) {
        if (!open) return
        val s = peer ?: return
        out.execute {
            try { write(s, line) } catch (e: IOException) { log("send: $e"); s.close() }
        }
    }

    private fun write(s: Socket, line: String) {
        s.getOutputStream().run { write((line + "\n").toByteArray()); flush() }
    }

    /** Null on end of stream; an oversized frame drops the connection. */
    private fun read(i: InputStream): String? {
        val b = ByteArrayOutputStream()
        while (true) {
            val x = i.read()
            if (x < 0) return null
            if (x == '\n'.code) return b.toString("UTF-8")
            b.write(x)
            if (b.size() > 16384) throw IOException("frame too long")
        }
    }

    @Synchronized
    fun close() {
        open = false
        try { peer?.close(); server?.close() } catch (e: IOException) { log("close: $e") }
        peer = null
        out.shutdown()
    }

    private companion object {
        const val VERSION = "2"
        const val PING = "PING"
        const val WELCOME = "{\"type\":\"welcome\"}"
        val JOIN = Regex("""\{"type":"join","v":(\d+),"code":"([A-Z0-9]{6})","id":"([0-9a-f-]{36})"\}""")
    }
}
