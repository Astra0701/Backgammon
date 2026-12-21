package com.nard.game

data class Move(val from: Int, val to: Int, val die: Int)
private fun opening() = IntArray(25).also { it[23] = 2; it[12] = 5; it[7] = 3; it[5] = 5 }

/** Each side counts along its own path: 0..23 are points, 24 is the bar, -1 is off. */
class Board(val c: Array<IntArray> = Array(2) { opening() }) {
    fun off(s: Int) = 15 - c[s].sum()
    fun key() = c[0].joinToString(",") + c[1].joinToString(",")
    fun pips(s: Int) = c[s].indices.sumOf { (it + 1) * c[s][it] }

    fun moves(s: Int, d: Int): List<Move> {
        val me = c[s]
        val from = if (me[24] > 0) listOf(24) else (0..23).filter { me[it] > 0 }
        return from.mapNotNull { f ->
            val t = f - d
            when {
                t >= 0 -> if (c[1 - s][23 - t] < 2) Move(f, t, d) else null
                (6..24).all { me[it] == 0 } && (t == -1 || (f + 1..5).all { me[it] == 0 }) -> Move(f, -1, d)
                else -> null
            }
        }
    }

    fun play(s: Int, m: Move) = Board(Array(2) { c[it].clone() }).also { b ->
        b.c[s][m.from]--
        if (m.to >= 0) {
            b.c[s][m.to]++
            val o = 23 - m.to
            if (b.c[1 - s][o] == 1) { b.c[1 - s][o] = 0; b.c[1 - s][24]++ }
        }
    }

    private fun best(s: Int, dice: List<Int>, memo: HashMap<String, Int>): Int = when {
        dice.isEmpty() -> 0
        off(s) == 15 -> dice.size
        else -> memo.getOrPut(key() + dice.sorted()) {
            dice.distinct().maxOf { d -> moves(s, d).maxOfOrNull { 1 + play(s, it).best(s, dice - d, memo) } ?: 0 }
        }
    }

    /** Legal next moves: as many dice as possible, and the larger one if only one fits. */
    fun legal(s: Int, dice: List<Int>, memo: HashMap<String, Int> = HashMap()): List<Move> {
        if (dice.isEmpty() || off(s) == 15) return emptyList()
        val n = best(s, dice, memo)
        val all = dice.distinct().flatMap { d -> moves(s, d).filter { 1 + play(s, it).best(s, dice - d, memo) == n } }
        if (n != 1 || dice.size != 2 || dice[0] == dice[1]) return all
        val big = all.maxOfOrNull { it.die }
        return all.filter { it.die == big }
    }

    fun turns(s: Int, dice: List<Int>): List<Pair<Board, List<Move>>> {
        val out = HashMap<String, Pair<Board, List<Move>>>()
        val seen = HashSet<String>()
        val memo = HashMap<String, Int>()
        fun go(b: Board, left: List<Int>, path: List<Move>) {
            if (!seen.add(b.key() + left.sorted())) return
            val next = b.legal(s, left, memo)
            if (next.isEmpty()) out[b.key()] = b to path
            else next.forEach { go(b.play(s, it), left - it.die, path + it) }
        }
        go(this, dice, emptyList())
        return out.values.toList()
    }

    /** 1 single, 2 gammon, 3 backgammon. */
    fun points(winner: Int): Int {
        val l = 1 - winner
        return if (off(l) > 0) 1 else if ((18..24).any { c[l][it] > 0 }) 3 else 2
    }
}

object Ai {
    private fun score(b: Board, s: Int, hard: Boolean): Int {
        val o = 1 - s
        var v = b.pips(o) - b.pips(s) + 10 * (b.off(s) - b.off(o))
        for (r in 0..23) {
            val n = b.c[s][r]
            if (n == 1 && (24 - r..24).any { b.c[o][it] > 0 }) v -= if (hard) 6 + (23 - r) / 2 else 8
            if (hard && n >= 2) v += if (r <= 5) 7 else 4
        }
        return if (hard) v + 12 * b.c[o][24] else v
    }

    /** Average of the opponent's best answer over all dice rolls. */
    private fun reply(b: Board, s: Int): Int {
        if (b.off(s) == 15) return Int.MAX_VALUE
        var sum = 0
        for (x in 1..6) for (y in x..6) {
            val dice = if (x == y) List(4) { x } else listOf(x, y)
            sum += b.turns(1 - s, dice).minOf { score(it.first, s, true) } * if (x == y) 1 else 2
        }
        return sum
    }

    fun choose(b: Board, s: Int, dice: List<Int>, level: String): List<Move> {
        val t = b.turns(s, dice)
        return when (level) {
            "easy" -> t.random()
            "medium" -> t.maxBy { score(it.first, s, false) }
            else -> t.sortedByDescending { score(it.first, s, true) }.take(4).maxBy { reply(it.first, s) }
        }.second
    }
}
