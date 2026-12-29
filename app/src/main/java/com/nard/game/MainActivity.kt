package com.nard.game

import android.app.Activity
import android.app.AlertDialog
import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.util.Log
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.webkit.*
import org.json.JSONArray
import org.json.JSONObject
import java.net.Inet4Address
import java.net.Socket
import java.security.SecureRandom
import kotlin.concurrent.thread

class MainActivity : Activity() {
    private lateinit var web: WebView
    private val ui = Handler(Looper.getMainLooper())
    private var board = Board()
    private var turn = 0
    private var dice = listOf<Int>()
    private var mode = "local"
    private var level = "medium"
    private var over = false
    private var locked = false
    private var started = false
    private var openingPending = false
    private var guest = false
    private var lan: Lan? = null
    private var session = 0
    private val rng = SecureRandom()
    private fun die() = rng.nextInt(6) + 1
    @Volatile private var last = "null"

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        web = WebView(this)
        web.setBackgroundColor(android.graphics.Color.rgb(9, 11, 18))
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.cacheMode = WebSettings.LOAD_DEFAULT
        web.settings.setRenderPriority(WebSettings.RenderPriority.HIGH)
        web.settings.setSupportZoom(false)
        web.isVerticalScrollBarEnabled = false
        web.isHorizontalScrollBarEnabled = false
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = true
            override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { recreate(); return true }
        }
        web.addJavascriptInterface(Bridge(), "AndroidNard")
        web.loadUrl("file:///android_asset/web/index.html")
        setContentView(web)
    }

    @Deprecated("Deprecated in Android API 33; retained for compatibility with the app's minimum SDK")
    override fun onBackPressed() {
        web.evaluateJavascript("window.handleAndroidBack ? window.handleAndroidBack() : false") { handled ->
            if (handled != "true" && !isFinishing) {
                val fa = resources.configuration.locales[0].language == "fa"
                AlertDialog.Builder(this)
                    .setTitle(if (fa) "خروج از بازی" else "Exit game")
                    .setMessage(if (fa) "می‌خواهید از برنامه خارج شوید؟" else "Do you want to exit the app?")
                    .setNegativeButton(if (fa) "ادامه بازی" else "Stay") { d, _ -> d.dismiss() }
                    .setPositiveButton(if (fa) "خروج" else "Exit") { _, _ -> finish() }
                    .show()
            }
        }
    }

    override fun onDestroy() { leave(); web.destroy(); super.onDestroy() }

    inner class Bridge {
        @JavascriptInterface fun startGame(m: String, d: String) { ui.post { if (m != "lan") { leave(); mode = m; level = d; newGame() } } }
        @JavascriptInterface fun rollDice() { ui.post { if (guest) lan?.send("ROLL") else roll(if (mode == "local") turn else 0) } }
        @JavascriptInterface fun requestMove(f: String, t: String) { ui.post { if (guest) lan?.send("MOVE $f $t") else move(if (mode == "local") turn else 0, f, t) } }
        @JavascriptInterface fun getGameState(): String = last
        @JavascriptInterface fun createRoom() { ui.post { host() } }
        @JavascriptInterface fun joinRoom(code: String) { ui.post { join(code) } }
        @JavascriptInterface fun sendGameAction(json: String) {
            ui.post {
                when (try { JSONObject(json).optString("type") } catch (_: Exception) { "" }) {
                    "leave" -> leave()
                    "restart" -> if (guest) { if (over) lan?.send("RESTART") else js(note("فقط میزبان می‌تواند بازی را از نو شروع کند")) } else newGame()
                }
            }
        }
    }

    private fun leave() {
        session++
        lan?.close(); lan = null
        guest = false; started = false; locked = false; over = false; openingPending = false
        dice = emptyList(); last = "null"
    }

    private fun later(ms: Long, run: () -> Unit) {
        val id = session
        ui.postDelayed({ if (id == session) run() }, ms)
    }

    private fun js(o: JSONObject) = web.evaluateJavascript("window.onNardEvent($o)", null)
    private fun event(type: String) = JSONObject().put("type", type)
    private fun emit(o: JSONObject) { js(o); if (!guest) lan?.send(o.toString()) }
    private fun note(text: String) = event("toast").put("text", text)
    private fun deny(side: Int, text: String) { if (lan != null && side == 1) lan?.send(note(text).toString()) else js(note(text)) }

    private fun newGame() {
        session++
        board = Board(); over = false
        dice = emptyList()
        turn = 0
        locked = false
        openingPending = true
        push()
    }

    private fun roll(side: Int) {
        if (over || (!openingPending && side != turn)) return deny(side, "نوبت شما نیست")
        if (locked || dice.isNotEmpty()) return
        if (openingPending) {
            val a = die()
            var b = die()
            while (b == a) b = die()
            turn = if (a > b) 0 else 1
            openingPending = false
            showDice(a, b)
        } else {
            showDice(die(), die())
        }
    }

    private fun showDice(a: Int, b: Int) {
        dice = if (a == b) List(4) { a } else listOf(a, b)
        locked = true
        emit(event("dice").put("values", JSONArray().put(a).put(b)))
        later(1100) { locked = false; push(); proceed() }
    }

    private fun proceed() {
        if (over) return
        if (board.legal(turn, dice).isEmpty()) {
            if (dice.isNotEmpty()) emit(note("حرکت ممکنی وجود ندارد"))
            locked = true
            later(700) {
                locked = false; turn = 1 - turn; dice = emptyList(); push()
                if (mode == "ai" && turn == 1) later(450) { roll(1) }
            }
        } else if (mode == "ai" && turn == 1) {
            val id = session
            val b = board
            val d = dice
            thread {
                val plan = Ai.choose(b, 1, d, level)
                ui.post {
                    plan.forEachIndexed { i, m ->
                        if (id == session) ui.postDelayed({ if (id == session) { apply(m); if (i == plan.lastIndex) proceed() } }, 800L * (i + 1))
                    }
                }
            }
        }
    }

    private fun move(side: Int, f: String, t: String) {
        if (over || locked || side != turn) return deny(side, "نوبت شما نیست")
        val m = board.legal(turn, dice)
            .filter { at(turn, it.from).toString() == f && at(turn, it.to).toString() == t }
            .minByOrNull { it.die } ?: return deny(side, "حرکت غیرقانونی")
        apply(m)
        proceed()
    }

    private fun apply(m: Move) {
        board = board.play(turn, m)
        dice = dice - m.die
        over = board.off(turn) == 15
        push(m)
        if (over) emit(event("over").put("winner", side(turn)).put("points", board.points(turn)))
    }

    private fun side(s: Int) = if (s == 0) "w" else "b"
    private fun at(s: Int, r: Int): Any = if (r == 24) "bar" else if (r < 0) "off" else if (s == 0) r else 23 - r

    private fun push(m: Move? = null) {
        val points = JSONArray()
        for (i in 0..23) {
            val w = board.c[0][i]
            val k = board.c[1][23 - i]
            points.put(if (w + k == 0) JSONObject.NULL else JSONObject().put("c", if (w > 0) "w" else "b").put("n", w + k))
        }
        val legal = JSONObject()
        if (!locked && !over && !(mode == "ai" && turn == 1)) board.legal(turn, dice).forEach {
            val key = at(turn, it.from).toString()
            val list = legal.optJSONArray(key) ?: JSONArray().also { a -> legal.put(key, a) }
            list.put(at(turn, it.to))
        }
        val state = JSONObject().put("points", points).put("turn", side(turn)).put("dice", JSONArray(dice)).put("legal", legal)
            .put("bar", JSONObject().put("w", board.c[0][24]).put("b", board.c[1][24]))
            .put("off", JSONObject().put("w", board.off(0)).put("b", board.off(1)))
        if (m != null) state.put("last", JSONObject().put("from", at(turn, m.from)).put("to", at(turn, m.to)))
        last = state.toString()
        emit(event("state").put("state", state))
    }

    private fun status(target: String, text: String) = js(event("status").put("target", target).put("text", text))

    private fun connectivity() = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager

    @Suppress("DEPRECATION")
    private fun wifi(): Network? = connectivity().allNetworks.firstOrNull {
        connectivity().getNetworkCapabilities(it)?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true
    }

    /** Hotspot Wi-Fi has no internet, so bind to Wi-Fi, but only for addresses on that Wi-Fi.
     *  A failed bind (for example under a VPN) falls back to normal routing. */
    private fun wifiSocket(host: String): Socket {
        val network = wifi() ?: return Socket()
        val prefix = host.substringBeforeLast('.') + "."
        val onWifi = connectivity().getLinkProperties(network)?.linkAddresses
            ?.any { it.address.hostAddress?.startsWith(prefix) == true } == true
        if (!onWifi) return Socket()
        val s = Socket()
        return try { network.bindSocket(s); s } catch (e: java.io.IOException) { s.close(); Socket() }
    }

    /** IPv4 addresses of every local interface, including this phone's own hotspot
     *  (which ConnectivityManager does not report as a Wi-Fi network). Mobile data and VPN are skipped. */
    private fun localAddresses(): List<String> = try {
        java.net.NetworkInterface.getNetworkInterfaces()?.toList().orEmpty()
            .filter { n -> n.isUp && !n.isLoopback && listOf("rmnet", "ccmni", "tun", "ppp", "dummy", "v4-").none { n.name.startsWith(it) } }
            .flatMap { it.inetAddresses.toList() }
            .filterIsInstance<Inet4Address>().filter { it.isSiteLocalAddress }.mapNotNull { it.hostAddress }
    } catch (e: java.net.SocketException) { Log.w("NardLan", "interfaces", e); emptyList() }

    /** First the Wi-Fi gateway (the hotspot phone), then every local /24. */
    private fun candidates(): List<List<String>> {
        val gateways = wifi()?.let { connectivity().getLinkProperties(it) }?.routes.orEmpty()
            .mapNotNull { it.gateway as? Inet4Address }
            .filter { !it.isAnyLocalAddress }.mapNotNull { it.hostAddress }.distinct()
        val own = localAddresses()
        val subnet = own.map { it.substringBeforeLast('.') }.distinct()
            .flatMap { p -> (1..254).map { "$p.$it" } }.filter { it !in own && it !in gateways }
        return listOf(gateways, subnet).filter { it.isNotEmpty() }
    }

    private fun link(onLine: (String) -> Unit, onStatus: (Net) -> Unit): Lan {
        val id = session
        return Lan({ line -> ui.post { if (id == session) onLine(line) } },
            { n -> ui.post { if (id == session) onStatus(n) } },
            { Log.w("NardLan", it) }, { host -> wifiSocket(host) })
    }

    private fun host() {
        leave()
        mode = "lan"
        val code = (1..6).map { "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".random() }.joinToString("")
        val link = link({ line ->
            val p = line.split(" ")
            when (p[0]) {
                "ROLL" -> roll(1)
                "MOVE" -> if (p.size == 3) move(1, p[1], p[2])
                "RESTART" -> if (over) newGame()
                else -> Log.w("NardLan", "ignored message: $line")
            }
        }, { n ->
            if (n != Net.UP) js(note("ارتباط قطع شد")) else {
                emit(event("start"))
                if (!started) { started = true; newGame() } else {
                    push()
                    if (over) emit(event("over").put("winner", side(turn)).put("points", board.points(turn)))
                }
            }
        })
        lan = link
        try {
            link.host(code)
            js(event("room").put("code", code))
            status("host", "منتظر بازیکن دوم")
        } catch (e: Exception) { Log.e("NardLan", "host failed", e); leave(); status("host", "ساخت اتاق ناموفق بود") }
    }

    private fun join(code: String) {
        if (!code.matches(Regex("[A-Z0-9]{6}"))) return
        leave()
        mode = "lan"; guest = true
        val link = link({ line ->
            try { js(JSONObject(line)) } catch (e: Exception) { Log.w("NardLan", "bad message", e) }
        }, { n ->
            status("join", when (n) {
                Net.UP -> "متصل شد"
                Net.BAD_CODE -> "wrongCode"
                Net.FULL -> "roomFull"
                Net.VERSION -> "oldVersion"
                else -> "اتصال برقرار نیست؛ دوباره تلاش کنید"
            })
            if (n == Net.DOWN || n == Net.UNREACHABLE) js(note("ارتباط با میزبان برقرار نیست"))
        })
        lan = link
        link.join(code) { candidates() }
    }
}
