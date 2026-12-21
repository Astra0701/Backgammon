package com.nard.game

import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.net.*
import java.util.concurrent.Executors
import kotlin.concurrent.thread

/** TCP 47000 for the game, UDP 47001 to find the host by room code. */
class Lan(private val onLine: (String) -> Unit, private val onStatus: (Boolean) -> Unit) {
    private val out = Executors.newSingleThreadExecutor()
    @Volatile private var socket: Socket? = null
    @Volatile private var open = true
    private var server: ServerSocket? = null
    private var beacon: DatagramSocket? = null

    fun host(code: String) {
        val srv = ServerSocket(47000).also { server = it }
        val udp = DatagramSocket(47001).also { beacon = it }
        thread {
            val p = DatagramPacket(ByteArray(32), 32)
            while (open) try {
                p.length = 32
                udp.receive(p)
                if (String(p.data, 0, p.length) == "NARD? $code") udp.send(DatagramPacket("NARD!".toByteArray(), 5, p.socketAddress))
            } catch (_: Exception) {}
        }
        thread {
            while (open) try {
                val s = srv.accept()
                s.soTimeout = 3000
                try {
                    if (read(s.getInputStream()) == "JOIN $code") {
                        s.soTimeout = 0
                        val old = socket
                        socket = s
                        old?.close()
                        onStatus(true)
                        thread { listen(s) }
                    } else s.close()
                } catch (_: Exception) { s.close() }
            } catch (_: Exception) {}
        }
    }

    fun join(code: String) {
        thread {
            try {
                val host = find(code)
                if (host == null) onStatus(false) else {
                    val s = Socket()
                    socket = s
                    s.connect(InetSocketAddress(host, 47000), 3000)
                    send("JOIN $code")
                    onStatus(true)
                    listen(s)
                }
            } catch (_: Exception) { if (open) onStatus(false) }
        }
    }

    private fun find(code: String): InetAddress? {
        DatagramSocket().use { u ->
            u.broadcast = true
            u.soTimeout = 1000
            val q = "NARD? $code".toByteArray()
            val targets = NetworkInterface.getNetworkInterfaces().toList()
                .flatMap { it.interfaceAddresses }.mapNotNull { it.broadcast } + InetAddress.getByName("255.255.255.255")
            repeat(5) {
                targets.forEach { try { u.send(DatagramPacket(q, q.size, it, 47001)) } catch (_: Exception) {} }
                try {
                    val p = DatagramPacket(ByteArray(32), 32)
                    u.receive(p)
                    return p.address
                } catch (_: SocketTimeoutException) {}
            }
        }
        return null
    }

    fun send(line: String) {
        if (open) out.execute {
            try { socket?.getOutputStream()?.run { write((line + "\n").toByteArray()); flush() } } catch (_: Exception) {}
        }
    }

    private fun read(i: InputStream): String? {
        val b = ByteArrayOutputStream()
        while (true) {
            val x = i.read()
            if (x < 0) return null
            if (x == '\n'.code) return b.toString("UTF-8")
            b.write(x)
            if (b.size() > 4096) return null
        }
    }

    private fun listen(s: Socket) {
        try {
            val i = s.getInputStream().buffered()
            while (open) onLine(read(i) ?: break)
        } catch (_: Exception) {
        } finally {
            s.close()
            if (open && socket === s) { socket = null; onStatus(false) }
        }
    }

    fun close() {
        open = false
        socket?.close(); server?.close(); beacon?.close()
        out.shutdown()
    }
}
