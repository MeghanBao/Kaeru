/**
 * Sentence Mining Service
 *
 * Manages saved sentences using IndexedDB via Dexie.
 * Supports saving, retrieving, deleting, and exporting sentences
 * in Anki-compatible CSV format.
 */

import Dexie from 'dexie'
import type { SentenceEntry } from '@/types/japanese'

/**
 * Dexie database for sentence mining
 */
class SentenceMiningDatabase extends Dexie {
    sentences!: Dexie.Table<SentenceEntry, number>

    constructor() {
        super('KaeruSentenceMining')
        this.version(1).stores({
            sentences: '++id, timestamp, sourceUrl',
        })
    }
}

const db = new SentenceMiningDatabase()

/**
 * Save a sentence to the mining library
 */
export async function saveSentence(entry: Omit<SentenceEntry, 'id' | 'timestamp'>): Promise<number> {
    const sentenceEntry: SentenceEntry = {
        ...entry,
        timestamp: Date.now(),
    }

    const id = await db.sentences.add(sentenceEntry)
    console.log(`[Kaeru] Saved sentence #${id}`)
    return id as number
}

/**
 * Get all saved sentences, most recent first
 */
export async function getAllSentences(): Promise<SentenceEntry[]> {
    return db.sentences.orderBy('timestamp').reverse().toArray()
}

/**
 * Get sentences by source URL
 */
export async function getSentencesByUrl(url: string): Promise<SentenceEntry[]> {
    return db.sentences.where('sourceUrl').equals(url).toArray()
}

/**
 * Delete a sentence by ID
 */
export async function deleteSentence(id: number): Promise<void> {
    await db.sentences.delete(id)
    console.log(`[Kaeru] Deleted sentence #${id}`)
}

/**
 * Get total sentence count
 */
export async function getSentenceCount(): Promise<number> {
    return db.sentences.count()
}

/**
 * Export all sentences as Anki-compatible CSV string
 *
 * Format: Japanese\tTranslation\tSource URL\tTimestamp\tHighlighted Word\tNotes
 * Uses tab separator for Anki compatibility
 */
export async function exportToCSV(): Promise<string> {
    const sentences = await getAllSentences()

    const header = 'Japanese\tTranslation\tSource URL\tDate\tHighlighted Word\tNotes'

    const rows = sentences.map((s) => {
        const date = new Date(s.timestamp).toISOString().split('T')[0]
        const fields = [
            escapeField(s.japanese),
            escapeField(s.translation),
            escapeField(s.sourceUrl),
            date,
            escapeField(s.highlightedWord || ''),
            escapeField(s.notes || ''),
        ]
        return fields.join('\t')
    })

    return [header, ...rows].join('\n')
}

/**
 * Export as downloadable file
 */
export async function downloadCSV(filename: string = 'kaeru-sentences.csv'): Promise<void> {
    const csv = await exportToCSV()
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' }) // BOM for Excel
    const url = URL.createObjectURL(blob)

    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()

    URL.revokeObjectURL(url)
}

/**
 * Escape a field value for CSV/TSV
 */
function escapeField(value: string): string {
    // Replace tabs and newlines
    return value
        .replace(/\t/g, ' ')
        .replace(/\n/g, ' ')
        .replace(/\r/g, '')
}

/**
 * Clear all mined sentences
 */
export async function clearAllSentences(): Promise<void> {
    await db.sentences.clear()
    console.log('[Kaeru] Cleared all mined sentences')
}
