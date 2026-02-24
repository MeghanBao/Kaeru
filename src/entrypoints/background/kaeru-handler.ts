/**
 * Kaeru Background Message Handler
 *
 * Handles messages from content scripts for:
 * - Japanese text tokenization (via kuromoji.js)
 * - Dictionary lookups
 * - JLPT level queries
 */

import { initializeAnalyzer, toFuriganaWords, tokenize } from '@/services/japanese-analyzer'
import { getJlptLevel, lookupWord } from '@/services/jmdict-service'

/**
 * Initialize kuromoji on extension startup
 */
async function initKaeru(): Promise<void> {
    try {
        console.log('[Kaeru] Initializing Japanese analyzer...')
        await initializeAnalyzer()
        console.log('[Kaeru] Japanese analyzer ready')
    }
    catch (err) {
        console.error('[Kaeru] Failed to initialize analyzer:', err)
    }
}

// Initialize on background script load
initKaeru()

/**
 * Message handler for Kaeru-specific messages
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // Tokenize text and return furigana words
    if (message.type === 'KAERU_TOKENIZE') {
        toFuriganaWords(message.text)
            .then(words => sendResponse({ words }))
            .catch(err => sendResponse({ error: err.message }))
        return true // async
    }

    // Raw tokenization
    if (message.type === 'KAERU_TOKENIZE_RAW') {
        tokenize(message.text)
            .then(tokens => sendResponse({ tokens }))
            .catch(err => sendResponse({ error: err.message }))
        return true
    }

    // Dictionary lookup
    if (message.type === 'KAERU_LOOKUP_WORD') {
        lookupWord(message.word)
            .then(entry => sendResponse({ entry }))
            .catch(err => sendResponse({ error: err.message }))
        return true
    }

    // JLPT level query
    if (message.type === 'KAERU_JLPT_LEVEL') {
        getJlptLevel(message.word)
            .then(level => sendResponse({ level }))
            .catch(err => sendResponse({ error: err.message }))
        return true
    }
})
