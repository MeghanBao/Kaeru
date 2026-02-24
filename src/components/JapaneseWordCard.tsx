/**
 * Japanese Word Card Component
 *
 * Floating card that displays detailed information about a Japanese word:
 * - Reading (hiragana)
 * - Base/dictionary form
 * - Part of speech
 * - JLPT level badge
 * - AI-generated contextual explanation
 * - Example sentences
 */

import { useState, useEffect } from 'react'
import type { WordCardEntry } from '@/types/japanese'
import { JlptLevel } from '@/types/japanese'

interface JapaneseWordCardProps {
    /** The word to display */
    word: WordCardEntry | null
    /** Position on screen */
    position: { x: number; y: number }
    /** Whether the card is visible */
    visible: boolean
    /** Close handler */
    onClose: () => void
    /** Mining handler - save sentence */
    onMineSentence?: (word: string) => void
}

/**
 * Get JLPT badge color
 */
function getJlptColor(level: JlptLevel): string {
    const colors: Record<string, string> = {
        N5: '#4CAF50', // Green - easiest
        N4: '#8BC34A', // Light green
        N3: '#FFC107', // Amber
        N2: '#FF9800', // Orange
        N1: '#F44336', // Red - hardest
        unknown: '#9E9E9E', // Grey
    }
    return colors[level] || colors.unknown
}

/**
 * JLPT Badge Component
 */
function JlptBadge({ level }: { level: JlptLevel }) {
    if (level === JlptLevel.Unknown)
        return null

    return (
        <span
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '2px 8px',
                borderRadius: '12px',
                fontSize: '11px',
                fontWeight: 700,
                color: '#fff',
                backgroundColor: getJlptColor(level),
                letterSpacing: '0.5px',
            }}
        >
            {level}
        </span>
    )
}

/**
 * Japanese Word Card Component
 */
export function JapaneseWordCard({
    word,
    position,
    visible,
    onClose,
    onMineSentence,
}: JapaneseWordCardProps) {
    const [isLoading, setIsLoading] = useState(false)

    if (!visible || !word)
        return null

    return (
        <div
            style={{
                position: 'fixed',
                left: `${Math.min(position.x, window.innerWidth - 340)}px`,
                top: `${Math.min(position.y + 10, window.innerHeight - 400)}px`,
                zIndex: 2147483647,
                width: '320px',
                maxHeight: '380px',
                overflow: 'auto',
                backgroundColor: '#1a1b2e',
                borderRadius: '12px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.08)',
                fontFamily: '"Noto Sans JP", "Hiragino Kaku Gothic ProN", sans-serif',
                color: '#e8e8f0',
                padding: '16px',
                animation: 'kaeru-card-appear 0.2s ease-out',
            }}
            onClick={e => e.stopPropagation()}
        >
            {/* Header: Word + Reading */}
            <div style={{ marginBottom: '12px' }}>
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '4px',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                        <span style={{ fontSize: '24px', fontWeight: 700, color: '#fff' }}>
                            {word.surface}
                        </span>
                        <JlptBadge level={word.jlptLevel} />
                    </div>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'none',
                            border: 'none',
                            color: '#888',
                            cursor: 'pointer',
                            fontSize: '18px',
                            padding: '4px',
                            lineHeight: 1,
                        }}
                        aria-label="Close"
                    >
                        ✕
                    </button>
                </div>

                {/* Reading */}
                <div style={{ fontSize: '14px', color: '#a0a0c0', marginBottom: '2px' }}>
                    {word.reading}
                </div>

                {/* Base form + POS */}
                <div style={{ fontSize: '12px', color: '#707090' }}>
                    {word.baseForm !== word.surface && (
                        <span>
                            辞書形:
                            {' '}
                            {word.baseForm}
                            {' '}
                            ·
                            {' '}
                        </span>
                    )}
                    <span>{word.partOfSpeech}</span>
                </div>
            </div>

            {/* Divider */}
            <div style={{ height: '1px', backgroundColor: 'rgba(255,255,255,0.08)', margin: '8px 0' }} />

            {/* Definitions */}
            {word.definitions.length > 0 && (
                <div style={{ marginBottom: '12px' }}>
                    <div style={{ fontSize: '11px', color: '#707090', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                        Definitions
                    </div>
                    <ol style={{ margin: 0, paddingLeft: '20px' }}>
                        {word.definitions.slice(0, 5).map((def, i) => (
                            <li key={i} style={{ fontSize: '13px', color: '#d0d0e0', marginBottom: '2px' }}>
                                {def}
                            </li>
                        ))}
                    </ol>
                </div>
            )}

            {/* AI Explanation */}
            {word.aiExplanation && (
                <div style={{ marginBottom: '12px' }}>
                    <div style={{ fontSize: '11px', color: '#707090', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                        💡 Context
                    </div>
                    <div style={{ fontSize: '13px', color: '#c0c0d8', lineHeight: '1.5' }}>
                        {word.aiExplanation}
                    </div>
                </div>
            )}

            {/* Example Sentences */}
            {word.examples && word.examples.length > 0 && (
                <div style={{ marginBottom: '12px' }}>
                    <div style={{ fontSize: '11px', color: '#707090', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                        Examples
                    </div>
                    {word.examples.slice(0, 2).map((ex, i) => (
                        <div key={i} style={{ marginBottom: '6px' }}>
                            <div style={{ fontSize: '13px', color: '#e8e8f0' }}>{ex.japanese}</div>
                            <div style={{ fontSize: '12px', color: '#8080a0' }}>{ex.translation}</div>
                        </div>
                    ))}
                </div>
            )}

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                {onMineSentence && (
                    <button
                        onClick={() => onMineSentence(word.surface)}
                        style={{
                            flex: 1,
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: 'rgba(76, 175, 80, 0.2)',
                            color: '#4CAF50',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            transition: 'background-color 0.2s',
                        }}
                        onMouseOver={e => (e.currentTarget.style.backgroundColor = 'rgba(76, 175, 80, 0.3)')}
                        onMouseOut={e => (e.currentTarget.style.backgroundColor = 'rgba(76, 175, 80, 0.2)')}
                    >
                        ⛏️ Mine Sentence
                    </button>
                )}
            </div>
        </div>
    )
}

export default JapaneseWordCard
