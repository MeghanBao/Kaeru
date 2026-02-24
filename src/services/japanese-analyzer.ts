/**
 * Japanese Morphological Analyzer Service
 *
 * Wraps kuromoji.js to provide tokenization and reading extraction
 * for Japanese text. Designed to run in the background service worker.
 */

import type { FuriganaWord, JapaneseToken } from '@/types/japanese'

// kuromoji is loaded dynamically
let tokenizer: any = null
let isInitializing = false
let initPromise: Promise<void> | null = null

/**
 * Convert katakana reading to hiragana
 */
function katakanaToHiragana(str: string): string {
    return str.replace(/[\u30A1-\u30F6]/g, (match) => {
        return String.fromCharCode(match.charCodeAt(0) - 0x60)
    })
}

/**
 * Check if a character is kanji
 */
function isKanji(char: string): boolean {
    const code = char.charCodeAt(0)
    // CJK Unified Ideographs: U+4E00 to U+9FFF
    // CJK Unified Ideographs Extension A: U+3400 to U+4DBF
    return (code >= 0x4E00 && code <= 0x9FFF) || (code >= 0x3400 && code <= 0x4DBF)
}

/**
 * Check if a string contains any kanji
 */
export function containsKanji(text: string): boolean {
    return Array.from(text).some(isKanji)
}

/**
 * Check if a string contains Japanese characters (hiragana, katakana, or kanji)
 */
export function containsJapanese(text: string): boolean {
    return /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF\u3400-\u4DBF]/.test(text)
}

/**
 * Map kuromoji part of speech to human-readable label
 */
function mapPartOfSpeech(pos: string, detail1: string): string {
    const posMap: Record<string, string> = {
        '名詞': 'Noun',
        '動詞': 'Verb',
        '形容詞': 'i-Adjective',
        '形容動詞': 'na-Adjective',
        '副詞': 'Adverb',
        '連体詞': 'Pre-noun Adjectival',
        '接続詞': 'Conjunction',
        '感動詞': 'Interjection',
        '助動詞': 'Auxiliary Verb',
        '助詞': 'Particle',
        '記号': 'Symbol',
        'フィラー': 'Filler',
    }

    let result = posMap[pos] || pos

    // Add detail for nouns
    if (pos === '名詞') {
        const detailMap: Record<string, string> = {
            '固有名詞': 'Proper Noun',
            '代名詞': 'Pronoun',
            '数': 'Numeral',
            '接尾': 'Suffix',
            '接続詞的': 'Conjunctive',
            'サ変接続': 'Suru Verb',
            '形容動詞語幹': 'na-Adj. Stem',
        }
        if (detailMap[detail1]) {
            result = detailMap[detail1]
        }
    }

    return result
}

/**
 * Initialize the kuromoji tokenizer
 * Dictionary files should be placed in the extension's public/kuromoji-dict/ directory
 */
export async function initializeAnalyzer(): Promise<void> {
    if (tokenizer)
        return
    if (initPromise)
        return initPromise

    isInitializing = true

    initPromise = new Promise((resolve, reject) => {
        import('kuromoji').then((kuromoji) => {
            const dictPath = chrome.runtime.getURL('kuromoji-dict/')

            kuromoji.default.builder({ dicPath: dictPath }).build((err: any, _tokenizer: any) => {
                if (err) {
                    isInitializing = false
                    initPromise = null
                    reject(new Error(`Failed to initialize kuromoji: ${err.message}`))
                    return
                }
                tokenizer = _tokenizer
                isInitializing = false
                resolve()
            })
        }).catch((err) => {
            isInitializing = false
            initPromise = null
            reject(err)
        })
    })

    return initPromise
}

/**
 * Tokenize Japanese text using kuromoji
 */
export async function tokenize(text: string): Promise<JapaneseToken[]> {
    await initializeAnalyzer()

    if (!tokenizer) {
        throw new Error('Tokenizer not initialized')
    }

    return tokenizer.tokenize(text) as JapaneseToken[]
}

/**
 * Convert tokenized results to furigana words
 */
export async function toFuriganaWords(text: string): Promise<FuriganaWord[]> {
    const tokens = await tokenize(text)

    return tokens.map((token) => {
        const hasKanjiChars = containsKanji(token.surface_form)
        const reading = token.reading
            ? katakanaToHiragana(token.reading)
            : token.surface_form

        return {
            surface: token.surface_form,
            reading,
            hasKanji: hasKanjiChars,
            baseForm: token.basic_form || token.surface_form,
            partOfSpeech: mapPartOfSpeech(token.pos, token.pos_detail_1),
        }
    })
}

/**
 * Check if the analyzer is ready
 */
export function isAnalyzerReady(): boolean {
    return tokenizer !== null
}

/**
 * Check if the analyzer is currently initializing
 */
export function isAnalyzerInitializing(): boolean {
    return isInitializing
}
