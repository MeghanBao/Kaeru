/**
 * JMdict Dictionary Service
 *
 * Provides Japanese dictionary lookups with JLPT level tagging.
 * Uses a pre-processed subset of JMdict stored in IndexedDB via Dexie.
 */

import Dexie from 'dexie'
import type { JMdictEntry, JlptLevel } from '@/types/japanese'

// JLPT word lists (common words by level)
// These are loaded from a bundled JSON file
let jlptData: Map<string, JlptLevel> | null = null

/**
 * Dexie database for JMdict entries
 */
class JMdictDatabase extends Dexie {
    entries!: Dexie.Table<JMdictEntry, number>

    constructor() {
        super('KaeruJMdict')
        this.version(1).stores({
            entries: '++entSeq, *kanji, *readings',
        })
    }
}

const db = new JMdictDatabase()

/**
 * Initialize the JLPT data from bundled JSON
 */
async function loadJlptData(): Promise<void> {
    if (jlptData)
        return

    try {
        const url = chrome.runtime.getURL('data/jlpt-words.json')
        const response = await fetch(url)
        const data = await response.json() as Record<string, string>

        jlptData = new Map()
        for (const [word, level] of Object.entries(data)) {
            jlptData.set(word, level as JlptLevel)
        }
    }
    catch (err) {
        console.warn('[Kaeru] Failed to load JLPT data:', err)
        jlptData = new Map()
    }
}

/**
 * Get JLPT level for a word
 */
export async function getJlptLevel(word: string): Promise<JlptLevel> {
    await loadJlptData()

    if (!jlptData)
        return 'unknown' as JlptLevel

    return jlptData.get(word) || ('unknown' as JlptLevel)
}

/**
 * Look up a word in the JMdict database
 */
export async function lookupWord(word: string): Promise<JMdictEntry | null> {
    try {
        // Try kanji lookup first
        let entry = await db.entries.where('kanji').equals(word).first()

        if (!entry) {
            // Try reading lookup
            entry = await db.entries.where('readings').equals(word).first()
        }

        if (entry) {
            // Attach JLPT level
            const level = await getJlptLevel(word)
            entry.jlptLevel = level
        }

        return entry || null
    }
    catch (err) {
        console.error('[Kaeru] Dictionary lookup error:', err)
        return null
    }
}

/**
 * Search for words matching a prefix
 */
export async function searchWords(prefix: string, limit: number = 10): Promise<JMdictEntry[]> {
    try {
        const kanjiResults = await db.entries
            .where('kanji')
            .startsWithIgnoreCase(prefix)
            .limit(limit)
            .toArray()

        const readingResults = await db.entries
            .where('readings')
            .startsWithIgnoreCase(prefix)
            .limit(limit)
            .toArray()

        // Merge and deduplicate
        const seen = new Set<number>()
        const results: JMdictEntry[] = []

        for (const entry of [...kanjiResults, ...readingResults]) {
            if (!seen.has(entry.entSeq)) {
                seen.add(entry.entSeq)
                results.push(entry)
            }
        }

        return results.slice(0, limit)
    }
    catch (err) {
        console.error('[Kaeru] Dictionary search error:', err)
        return []
    }
}

/**
 * Check if the dictionary database has been populated
 */
export async function isDatabasePopulated(): Promise<boolean> {
    try {
        const count = await db.entries.count()
        return count > 0
    }
    catch {
        return false
    }
}

/**
 * Populate the dictionary database from bundled data
 */
export async function populateDatabase(entries: JMdictEntry[]): Promise<void> {
    try {
        await db.entries.bulkPut(entries)
        console.log(`[Kaeru] Loaded ${entries.length} dictionary entries`)
    }
    catch (err) {
        console.error('[Kaeru] Failed to populate dictionary:', err)
    }
}
