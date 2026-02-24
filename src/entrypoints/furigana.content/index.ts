/**
 * Furigana Content Script
 *
 * WXT content script that walks the DOM to find Japanese text nodes,
 * sends them to the background for kuromoji tokenization, and injects
 * <ruby> annotations for furigana display.
 */

import { FuriganaMode } from '@/types/japanese'
import type { FuriganaWord } from '@/types/japanese'

// Configuration
let currentMode: FuriganaMode = FuriganaMode.Off
let isProcessing = false

// Marker attribute to avoid re-processing
const PROCESSED_ATTR = 'data-kaeru-furigana'

/**
 * Check if a text node contains kanji characters
 */
function hasKanji(text: string): boolean {
    return /[\u4E00-\u9FFF\u3400-\u4DBF]/.test(text)
}

/**
 * Check if an element should be skipped (scripts, styles, etc.)
 */
function shouldSkipElement(element: Element): boolean {
    const skipTags = new Set([
        'SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION',
        'CODE', 'PRE', 'NOSCRIPT', 'SVG', 'MATH', 'RUBY',
    ])

    if (skipTags.has(element.tagName))
        return true

    // Skip already processed elements
    if (element.hasAttribute(PROCESSED_ATTR))
        return true

    // Skip contenteditable elements
    if (element.getAttribute('contenteditable') === 'true')
        return true

    return false
}

/**
 * Create a ruby element for a furigana word
 */
function createRubyElement(word: FuriganaWord): HTMLElement {
    if (!word.hasKanji || word.surface === word.reading) {
        // No kanji or reading is same as surface - just return text
        const span = document.createElement('span')
        span.textContent = word.surface
        return span
    }

    const ruby = document.createElement('ruby')
    ruby.textContent = word.surface

    const rt = document.createElement('rt')
    rt.textContent = word.reading
    rt.style.fontSize = '0.6em'
    rt.style.lineHeight = '1'
    rt.style.color = 'inherit'
    rt.style.opacity = '0.8'

    ruby.appendChild(rt)
    return ruby
}

/**
 * Process a single text node and replace it with ruby annotations
 */
async function processTextNode(textNode: Text): Promise<void> {
    const text = textNode.textContent || ''

    if (!hasKanji(text) || text.trim().length === 0)
        return

    // Send to background for tokenization
    try {
        const response = await chrome.runtime.sendMessage({
            type: 'KAERU_TOKENIZE',
            text,
        })

        if (!response || !response.words)
            return

        const words: FuriganaWord[] = response.words

        // Create a document fragment with ruby elements
        const fragment = document.createDocumentFragment()

        for (const word of words) {
            if (currentMode === FuriganaMode.All) {
                fragment.appendChild(createRubyElement(word))
            }
            else {
                // For UnknownOnly mode or Off mode, just add text
                const textEl = document.createTextNode(word.surface)
                fragment.appendChild(textEl)
            }
        }

        // Replace the text node with the fragment
        const parent = textNode.parentNode
        if (parent) {
            const wrapper = document.createElement('span')
            wrapper.setAttribute(PROCESSED_ATTR, 'true')
            wrapper.appendChild(fragment)
            parent.replaceChild(wrapper, textNode)
        }
    }
    catch (err) {
        console.error('[Kaeru] Failed to process text node:', err)
    }
}

/**
 * Walk the DOM tree and process all Japanese text nodes
 */
async function walkAndProcess(root: Element): Promise<void> {
    if (shouldSkipElement(root))
        return

    const walker = document.createTreeWalker(
        root,
        NodeFilter.SHOW_TEXT,
        {
            acceptNode(node) {
                const parent = node.parentElement
                if (parent && shouldSkipElement(parent))
                    return NodeFilter.FILTER_REJECT

                if (!node.textContent || !hasKanji(node.textContent))
                    return NodeFilter.FILTER_REJECT

                return NodeFilter.FILTER_ACCEPT
            },
        },
    )

    // Collect all text nodes first (to avoid modifying the tree while walking)
    const textNodes: Text[] = []
    let node: Node | null = walker.nextNode()
    while (node) {
        textNodes.push(node as Text)
        node = walker.nextNode()
    }

    // Process in batches to avoid blocking the main thread
    const BATCH_SIZE = 20
    for (let i = 0; i < textNodes.length; i += BATCH_SIZE) {
        const batch = textNodes.slice(i, i + BATCH_SIZE)
        await Promise.all(batch.map(processTextNode))

        // Yield to main thread between batches
        if (i + BATCH_SIZE < textNodes.length) {
            await new Promise(resolve => setTimeout(resolve, 0))
        }
    }
}

/**
 * Remove all furigana annotations from the page
 */
function removeFurigana(): void {
    const processedElements = document.querySelectorAll(`[${PROCESSED_ATTR}]`)
    processedElements.forEach((el) => {
        const textContent = el.textContent || ''
        const textNode = document.createTextNode(textContent)
        el.parentNode?.replaceChild(textNode, el)
    })
}

/**
 * Apply furigana based on current mode
 */
export async function applyFurigana(mode: FuriganaMode): Promise<void> {
    if (isProcessing)
        return

    currentMode = mode
    isProcessing = true

    try {
        if (mode === FuriganaMode.Off) {
            removeFurigana()
        }
        else {
            // Remove existing furigana first
            removeFurigana()
            // Process the page
            await walkAndProcess(document.body)
        }
    }
    finally {
        isProcessing = false
    }
}

/**
 * Observe DOM mutations to process dynamically added content
 */
let observer: MutationObserver | null = null

export function startObserving(): void {
    if (observer)
        return

    observer = new MutationObserver((mutations) => {
        if (currentMode === FuriganaMode.Off)
            return

        for (const mutation of mutations) {
            for (const addedNode of mutation.addedNodes) {
                if (addedNode.nodeType === Node.ELEMENT_NODE) {
                    walkAndProcess(addedNode as Element).catch(console.error)
                }
            }
        }
    })

    observer.observe(document.body, {
        childList: true,
        subtree: true,
    })
}

export function stopObserving(): void {
    if (observer) {
        observer.disconnect()
        observer = null
    }
}

/**
 * Listen for messages from popup/options to change furigana mode
 */
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === 'KAERU_SET_FURIGANA_MODE') {
        const mode = message.mode as FuriganaMode
        applyFurigana(mode)
            .then(() => sendResponse({ success: true }))
            .catch(err => sendResponse({ success: false, error: err.message }))
        return true // Keep the message channel open for async response
    }

    if (message.type === 'KAERU_MINE_SENTENCE') {
        // Get selected text or sentence at cursor
        const selection = window.getSelection()
        const selectedText = selection?.toString()?.trim() || ''

        sendResponse({
            success: true,
            sentence: selectedText,
            url: window.location.href,
            title: document.title,
        })
        return true
    }
})
