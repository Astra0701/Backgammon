package com.nard.game

import org.junit.After
import org.junit.Assert.*
import org.junit.Test
import java.net.ServerSocket
import java.net.Socket
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit

class LanTest {
    private val links = mutableListOf<Lan>()
    private class End { val status = LinkedBlockingQueue<Net>(); val lines = LinkedBlockingQueue<String>() }
    private fun <T> LinkedBlockingQueue<T>.next(): T? = poll(5, TimeUnit.SECONDS)
    private fun lan(e: End, port: Int = 0, socket: (String) -> Socket = { Socket() }) =
        Lan({ e.lines.add(it) }, { e.status.add(it) }, {}, socket, port, 1500, 100).also { links.add(it) }
    private val local = { listOf(listOf("localhost")) }

    @After fun closeAll() = links.forEach { it.close() }

    private fun pair(h: End, g: End): Triple<Lan, Lan, Int> {
        val host = lan(h)
        val port = host.host("ABC234")
        val guest = lan(g, port)
        guest.join("ABC234", local)
        assertEquals(Net.UP, g.status.next())
        assertEquals(Net.UP, h.status.next())
        return Triple(host, guest, port)
    }

    @Test fun validCodeAndOrderedSync() {
        val h = End(); val g = End()
        val (host, guest, _) = pair(h, g)
        val states = (1..50).map { "{\"type\":\"state\",\"n\":$it}" }
        states.forEach { host.send(it) }
        assertEquals(states, states.map { g.lines.next() })
        guest.send("MOVE 23 20")
        assertEquals("MOVE 23 20", h.lines.next())
    }

    @Test fun invalidCode() {
        val h = End(); val g = End()
        val port = lan(h).host("ABC234")
        lan(g, port).join("ZZZ999", local)
        assertEquals(Net.BAD_CODE, g.status.next())
        assertNull(h.status.poll())
    }

    @Test fun hostUnavailable() {
        val free = ServerSocket(0).use { it.localPort }
        val g = End()
        lan(g, free).join("ABC234", local)
        assertEquals(Net.UNREACHABLE, g.status.next())
    }

    @Test fun silentHostTimesOut() {
        ServerSocket(0).use { mute ->
            val g = End()
            lan(g, mute.localPort).join("ABC234", local)
            assertEquals(Net.UNREACHABLE, g.status.poll(10, TimeUnit.SECONDS))
        }
    }

    @Test fun clientDisconnect() {
        val h = End(); val g = End()
        pair(h, g).second.close()
        assertEquals(Net.DOWN, h.status.next())
    }

    @Test fun hostDisconnect() {
        val h = End(); val g = End()
        pair(h, g).first.close()
        assertEquals(Net.DOWN, g.status.next())
    }

    @Test fun malformedAndOversizedAreDropped() {
        val h = End()
        val port = lan(h).host("ABC234")
        Socket("localhost", port).use {
            it.getOutputStream().write("garbage\n".toByteArray())
            assertTrue(it.getInputStream().bufferedReader().readLine().contains("BAD_REQUEST"))
        }
        Socket("localhost", port).use {
            it.soTimeout = 5000
            it.getOutputStream().write(ByteArray(20000) { 65 })
            val closed = try { it.getInputStream().read() < 0 } catch (e: java.net.SocketException) { true }
            assertTrue(closed)
        }
        assertNull(h.status.poll())
    }

    @Test fun secondGuestIsRefused() {
        val h = End(); val g = End(); val late = End()
        val port = pair(h, g).third
        lan(late, port).join("ABC234", local)
        assertEquals(Net.FULL, late.status.next())
    }

    @Test fun reconnectsAfterDrop() {
        val h = End(); val g = End(); val made = LinkedBlockingQueue<Socket>()
        val host = lan(h)
        val port = host.host("ABC234")
        lan(g, port) { Socket().also { made.add(it) } }.join("ABC234", local)
        assertEquals(Net.UP, g.status.next())
        made.next()!!.close()
        assertEquals(Net.DOWN, g.status.next())
        assertEquals(Net.UP, g.status.next())
        host.send("after")
        assertEquals("after", g.lines.next())
    }
}
