/**
 * Sentence Library Page Component
 *
 * Displays all mined sentences with search, filter, delete,
 * and CSV export functionality. Used in the options page.
 */

import { useState, useEffect, useCallback } from 'react'
import type { SentenceEntry } from '@/types/japanese'
import {
    getAllSentences,
    deleteSentence,
    downloadCSV,
    getSentenceCount,
    clearAllSentences,
} from '@/services/sentence-mining-service'

/**
 * Sentence Library Component
 */
export function SentenceLibrary() {
    const [sentences, setSentences] = useState<SentenceEntry[]>([])
    const [filteredSentences, setFilteredSentences] = useState<SentenceEntry[]>([])
    const [searchQuery, setSearchQuery] = useState('')
    const [isLoading, setIsLoading] = useState(true)
    const [totalCount, setTotalCount] = useState(0)

    // Load sentences on mount
    useEffect(() => {
        loadSentences()
    }, [])

    // Filter sentences when search query changes
    useEffect(() => {
        if (!searchQuery.trim()) {
            setFilteredSentences(sentences)
            return
        }

        const query = searchQuery.toLowerCase()
        setFilteredSentences(
            sentences.filter(
                s =>
                    s.japanese.toLowerCase().includes(query)
                    || s.translation.toLowerCase().includes(query)
                    || (s.highlightedWord && s.highlightedWord.toLowerCase().includes(query))
                    || (s.notes && s.notes.toLowerCase().includes(query)),
            ),
        )
    }, [searchQuery, sentences])

    const loadSentences = async () => {
        setIsLoading(true)
        try {
            const all = await getAllSentences()
            setSentences(all)
            setFilteredSentences(all)
            const count = await getSentenceCount()
            setTotalCount(count)
        }
        catch (err) {
            console.error('[Kaeru] Failed to load sentences:', err)
        }
        finally {
            setIsLoading(false)
        }
    }

    const handleDelete = useCallback(async (id: number) => {
        if (!confirm('Delete this sentence?'))
            return
        await deleteSentence(id)
        await loadSentences()
    }, [])

    const handleExport = useCallback(async () => {
        await downloadCSV()
    }, [])

    const handleClearAll = useCallback(async () => {
        if (!confirm('Clear ALL mined sentences? This cannot be undone.'))
            return
        await clearAllSentences()
        await loadSentences()
    }, [])

    const formatDate = (timestamp: number): string => {
        return new Date(timestamp).toLocaleDateString('ja-JP', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        })
    }

    return (
        <div style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                <div>
                    <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700 }}>
                        ⛏️ Sentence Library
                    </h2>
                    <p style={{ margin: '4px 0 0', fontSize: '13px', opacity: 0.6 }}>
                        {totalCount}
                        {' '}
                        sentences saved
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                        onClick={handleExport}
                        disabled={sentences.length === 0}
                        style={{
                            padding: '8px 16px',
                            borderRadius: '8px',
                            border: '1px solid rgba(76, 175, 80, 0.3)',
                            backgroundColor: 'rgba(76, 175, 80, 0.1)',
                            color: '#4CAF50',
                            fontSize: '13px',
                            fontWeight: 600,
                            cursor: sentences.length === 0 ? 'not-allowed' : 'pointer',
                            opacity: sentences.length === 0 ? 0.5 : 1,
                        }}
                    >
                        📥 Export CSV (Anki)
                    </button>
                    <button
                        onClick={handleClearAll}
                        disabled={sentences.length === 0}
                        style={{
                            padding: '8px 16px',
                            borderRadius: '8px',
                            border: '1px solid rgba(244, 67, 54, 0.3)',
                            backgroundColor: 'rgba(244, 67, 54, 0.1)',
                            color: '#F44336',
                            fontSize: '13px',
                            fontWeight: 600,
                            cursor: sentences.length === 0 ? 'not-allowed' : 'pointer',
                            opacity: sentences.length === 0 ? 0.5 : 1,
                        }}
                    >
                        🗑️ Clear All
                    </button>
                </div>
            </div>

            {/* Search */}
            <div style={{ marginBottom: '16px' }}>
                <input
                    type="text"
                    placeholder="Search sentences..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        color: 'inherit',
                        fontSize: '14px',
                        outline: 'none',
                        boxSizing: 'border-box',
                    }}
                />
            </div>

            {/* Sentences List */}
            {isLoading
                ? (
                    <div style={{ textAlign: 'center', padding: '40px', opacity: 0.5 }}>
                        Loading...
                    </div>
                )
                : filteredSentences.length === 0
                    ? (
                        <div style={{ textAlign: 'center', padding: '40px', opacity: 0.5 }}>
                            {searchQuery ? 'No matching sentences found' : 'No sentences saved yet. Click ⛏️ Mine Sentence on any word card to start!'}
                        </div>
                    )
                    : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {filteredSentences.map(sentence => (
                                <div
                                    key={sentence.id}
                                    style={{
                                        padding: '14px 16px',
                                        borderRadius: '10px',
                                        backgroundColor: 'rgba(255, 255, 255, 0.03)',
                                        border: '1px solid rgba(255, 255, 255, 0.06)',
                                        transition: 'background-color 0.2s',
                                    }}
                                >
                                    {/* Japanese text */}
                                    <div style={{ fontSize: '16px', fontWeight: 500, marginBottom: '4px', lineHeight: 1.6 }}>
                                        {sentence.japanese}
                                    </div>

                                    {/* Translation */}
                                    <div style={{ fontSize: '13px', opacity: 0.6, marginBottom: '8px' }}>
                                        {sentence.translation}
                                    </div>

                                    {/* Meta row */}
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', opacity: 0.4 }}>
                                        <div style={{ display: 'flex', gap: '12px' }}>
                                            <span>{formatDate(sentence.timestamp)}</span>
                                            {sentence.highlightedWord && (
                                                <span>
                                                    📌
                                                    {sentence.highlightedWord}
                                                </span>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => sentence.id && handleDelete(sentence.id)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                color: '#F44336',
                                                cursor: 'pointer',
                                                fontSize: '12px',
                                                padding: '2px 6px',
                                                opacity: 0.6,
                                            }}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
        </div>
    )
}

export default SentenceLibrary
