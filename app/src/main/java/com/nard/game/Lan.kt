package com.nard.game

import android.content.Context
import android.net.wifi.WifiManager
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.net.*
import java.util.concurrent.Executors
import kotlin.concurrent.thread

/** TCP 47000 for the game, UDP 47001 to find the host by room code. */
class Lan(context: Context, private val onLine: (String) -> Unit, private val onStatus: (Boolean) -> Unit) {
    private val appContext = context.applicationContext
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
            // First try the hotspot gateway directly over TCP. This avoids UDP broadcast,
            // which Android hotspot implementations may filter between connected clients.
            val gateway = hotspotGateway()
            if (gateway != null && connectToHost(gateway, code)) return@thread

            // Fallback for ordinary Wi-Fi networks where discovery broadcasts are allowed.
            val discovered = find(code)
            if (discovered != null && (gateway == null || !discovered.address.contentEquals(gateway.address))) {
                if (connectToHost(discovered, code)) return@thread
            }
            if (open) onStatus(false)
        }
    }

    private fun connectToHost(host: InetAddress, code: String): Boolean {
        var s: Socket? = null
        return try {
            s = Socket()
            s.connect(InetSocketAddress(host, 47000), 3500)
            s.soTimeout = 3500
            s.getOutputStream().run {
                write(("JOIN $code\\n").toByteArray())
                flush()
            }
            s.soTimeout = 0
            socket = s
            onStatus(true)
            listen(s)
            true
        } catch (_: Exception) {
            try { s?.close() } catch (_: Exception) {}
            false
        }
    }

    private fun hotspotGateway(): InetAddress? {
        return try {
            val wifi = appContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
            val gateway = wifi.dhcpInfo?.gateway ?: 0
            if (gateway == 0) null else InetAddress.getByAddress(byteArrayOf(
                (gateway and 0xff).toByte(),
                ((gateway ushr 8) and 0xff).toByte(),
                ((gateway ushr 16) and 0xff).toByte(),
                ((gateway ushr 24) and 0xff).toByte()
            ))
        } catch (_: Exception) { null }
    }

    private fun find(code: String): InetAddress? {
        DatagramSocket().use { u ->
            u.broadcast = true
            u.soTimeout = 900
            val q = "NARD? $code".toByteArray()
            val targets = linkedSetOf<InetAddress>()

            // On Android hotspots, the DHCP gateway is normally the phone hosting the room.
            // Probe it directly first because some hotspot implementations suppress broadcasts.
            try {
                val wifi = appContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
                val gateway = wifi.dhcpInfo?.gateway ?: 0
                if (gateway != 0) {
                    val ip = InetAddress.getByAddress(byteArrayOf(
                        (gateway and 0xff).toByte(),
                        ((gateway ushr 8) and 0xff).toByte(),
                        ((gateway ushr 16) and 0xff).toByte(),
                        ((gateway ushr 24) and 0xff).toByte()
                    ))
                    targets.add(ip)
                }
            } catch (_: Exception) {}

            try {
                NetworkInterface.getNetworkInterfaces()?.toList()
                    ?.flatMap { it.interfaceAddresses }
                    ?.mapNotNull { it.broadcast }
                    ?.forEach { targets.add(it) }
            } catch (_: Exception) {}
            try { targets.add(InetAddress.getByName("255.255.255.255")) } catch (_: Exception) {}

            repeat(5) {
                targets.forEach { try { u.send(DatagramPacket(q, q.size, it, 47001)) } catch (_: Exception) {} }
                val deadline = System.currentTimeMillis() + 900
                while (System.currentTimeMillis() < deadline) {
                    try {
                        val p = DatagramPacket(ByteArray(32), 32)
                        u.receive(p)
                        if (String(p.data, 0, p.length) == "NARD!") return p.address
                    } catch (_: SocketTimeoutException) {
                        break
                    } catch (_: Exception) {
                        break
                    }
                }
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
