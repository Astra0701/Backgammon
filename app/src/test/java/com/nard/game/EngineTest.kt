package com.nard.game

import org.junit.Assert.*
import org.junit.Test

class EngineTest {
    private fun side(vararg p: Pair<Int, Int>) = IntArray(25).also { a -> p.forEach { a[it.first] = it.second } }

    @Test fun legalAndBlocked() {
        val moves = Board().legal(0, listOf(3, 5))
        assertTrue(Move(23, 20, 3) in moves)
        assertFalse(Move(5, 0, 5) in moves)
    }
    @Test fun doublesUseFourDice() = assertTrue(Board().turns(0, List(4) { 1 }).all { it.second.size == 4 })
    @Test fun barEntersFirst() {
        val b = Board(arrayOf(side(24 to 1, 5 to 14), side(5 to 15)))
        assertTrue(b.legal(0, listOf(1, 2)).all { it.from == 24 })
    }
    @Test fun hitSendsToBar() {
        val b = Board(arrayOf(side(10 to 1), side(16 to 1))).play(0, Move(10, 7, 3))
        assertEquals(1, b.c[1][24])
    }
    @Test fun bearOffWithBiggerDie() = assertEquals(listOf(Move(2, -1, 6)), Board(arrayOf(side(2 to 1), side(5 to 15))).legal(0, listOf(6)))
    @Test fun oversizedBearOffCannotSkipHigherChecker() {
        val b = Board(arrayOf(side(2 to 1, 4 to 1), side(5 to 15)))
        assertFalse(b.legal(0, listOf(6)).any { it.from == 2 && it.to == -1 })
    }
    @Test fun oversizedBearOffAllowedWhenNoHigherCheckerRemains() {
        val b = Board(arrayOf(side(2 to 1, 1 to 1), side(5 to 15)))
        assertTrue(Move(2, -1, 6) in b.legal(0, listOf(6)))
    }
    @Test fun mustUseLargerDie() {
        val b = Board(arrayOf(side(10 to 1), side(20 to 2)))
        assertEquals(listOf(Move(10, 6, 4)), b.legal(0, listOf(3, 4)))
    }
    @Test fun backgammonScoresThree() = assertEquals(3, Board(arrayOf(side(), side(20 to 15))).points(0))
}
