/**
 * Japanese language types for Kaeru extension
 */

/** A single token from kuromoji.js morphological analysis */
export interface JapaneseToken {
    /** Surface form (as it appears in text) */
    surface_form: string
    /** Part of speech */
    pos: string
    /** Part of speech detail 1 */
    pos_detail_1: string
    /** Part of speech detail 2 */
    pos_detail_2: string
    /** Part of speech detail 3 */
    pos_detail_3: string
    /** Conjugation type */
    conjugated_type: string
    /** Conjugation form */
    conjugated_form: string
    /** Base/dictionary form */
    basic_form: string
    /** Reading in katakana */
    reading: string | undefined
    /** Pronunciation in katakana */
    pronunciation: string | undefined
}

/** Furigana display mode */
export enum FuriganaMode {
    /** Show furigana on all kanji */
    All = 'all',
    /** Show furigana only on unknown words */
    UnknownOnly = 'unknown-only',
    /** Hide all furigana */
    Off = 'off',
}

/** JLPT level */
export enum JlptLevel {
    N5 = 'N5',
    N4 = 'N4',
    N3 = 'N3',
    N2 = 'N2',
    N1 = 'N1',
    Unknown = 'unknown',
}

/** A processed word with furigana information */
export interface FuriganaWord {
    /** Original text */
    surface: string
    /** Reading in hiragana */
    reading: string
    /** Whether the word contains kanji */
    hasKanji: boolean
    /** Base/dictionary form */
    baseForm: string
    /** Part of speech (human-readable) */
    partOfSpeech: string
}

/** A word card entry with dictionary + AI data */
export interface WordCardEntry {
    /** Surface form of the word */
    surface: string
    /** Hiragana reading */
    reading: string
    /** Dictionary/base form */
    baseForm: string
    /** Part of speech */
    partOfSpeech: string
    /** JLPT level */
    jlptLevel: JlptLevel
    /** English definitions */
    definitions: string[]
    /** AI-generated contextual explanation */
    aiExplanation?: string
    /** Example sentences */
    examples?: Array<{
        japanese: string
        reading: string
        translation: string
    }>
}

/** A mined sentence entry */
export interface SentenceEntry {
    /** Unique ID */
    id?: number
    /** Original Japanese sentence */
    japanese: string
    /** Translation */
    translation: string
    /** Source URL */
    sourceUrl: string
    /** Timestamp when saved */
    timestamp: number
    /** Optional: highlighted word in sentence */
    highlightedWord?: string
    /** Optional: notes */
    notes?: string
}

/** JMdict dictionary entry (simplified) */
export interface JMdictEntry {
    /** Entry sequence number */
    entSeq: number
    /** Kanji forms */
    kanji: string[]
    /** Kana readings */
    readings: string[]
    /** Senses/definitions */
    senses: Array<{
        /** Part of speech tags */
        pos: string[]
        /** English glosses */
        gloss: string[]
    }>
    /** JLPT level if known */
    jlptLevel?: JlptLevel
}
