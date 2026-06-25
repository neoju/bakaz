import type { Word } from '../types';

let dictionary: Map<string, string[]> | null = null;
let initPromise: Promise<void> | null = null;

/**
 * Comprehensive list of English IPA phoneme symbols.
 * Sorted longest-first for greedy tokenization.
 */
const IPA_SYMBOLS: string[] = [
  // Diphthongs (2 chars)
  'eɪ',
  'aɪ',
  'ɔɪ',
  'aʊ',
  'oʊ',
  'ɪə',
  'ɛə',
  'ʊə',
  'əʊ',
  'ɑɪ',
  'ɔʊ',
  // Affricates (2 chars)
  'tʃ',
  'dʒ',
  // Vowels with length mark (2 chars)
  'ɑː',
  'ɔː',
  'ɜː',
  'iː',
  'uː',
  // Special vowel symbols (2 chars in JS string length)
  'ɪ̈',
  'ᵻ',
  // Vowels (1 char)
  'i',
  'ɪ',
  'e',
  'æ',
  'ɑ',
  'ɒ',
  'ɔ',
  'ʊ',
  'u',
  'ʌ',
  'ə',
  'ɜ',
  'ɚ',
  'ɝ',
  // Consonants (1 char)
  'p',
  'b',
  't',
  'd',
  'k',
  'g',
  'f',
  'v',
  'θ',
  'ð',
  's',
  'z',
  'ʃ',
  'ʒ',
  'h',
  'm',
  'n',
  'ŋ',
  'l',
  'r',
  'w',
  'j',
  'x',
  'χ',
].sort((a, b) => b.length - a.length);

function tokenizeIpa(ipa: string): string[] {
  const phonemes: string[] = [];
  let i = 0;

  while (i < ipa.length) {
    let matched = false;

    for (const symbol of IPA_SYMBOLS) {
      if (ipa.substring(i, i + symbol.length) === symbol) {
        phonemes.push(symbol);
        i += symbol.length;
        matched = true;
        break;
      }
    }

    if (!matched) {
      // Skip unrecognized character
      i += 1;
    }
  }

  return phonemes;
}

function parsePhonetic(phonetic: string): string[] {
  // Strip leading/trailing slashes
  let cleaned = phonetic;
  if (cleaned.startsWith('/')) cleaned = cleaned.slice(1);
  if (cleaned.endsWith('/')) cleaned = cleaned.slice(0, -1);

  // Remove stress marks: ˈ (U+02C8) and ˌ (U+02CC)
  cleaned = cleaned.replace(/[\u02C8\u02CC]/g, '');

  return tokenizeIpa(cleaned);
}

export async function initPhonemes(): Promise<void> {
  if (dictionary !== null) return;
  if (initPromise !== null) return initPromise;

  initPromise = (async () => {
    const response = await fetch('/words.json');
    if (!response.ok) {
      throw new Error(
        `Failed to fetch words.json: ${response.status} ${response.statusText}`,
      );
    }

    const words: Word[] = await response.json();
    dictionary = new Map();

    for (const entry of words) {
      if (typeof entry.word !== 'string' || typeof entry.phonetic !== 'string') {
        continue;
      }
      const phonemes = parsePhonetic(entry.phonetic);
      dictionary.set(entry.word.toLowerCase(), phonemes);
    }
  })();

  return initPromise;
}

export function getPhonemes(word: string): string[] {
  if (dictionary === null) {
    return word.split('');
  }

  const parts = word.split(/\s+/).filter((p) => p.length > 0);
  const result: string[] = [];

  for (const part of parts) {
    const lower = part.toLowerCase();
    const phonemes = dictionary.get(lower);
    if (phonemes) {
      result.push(...phonemes);
    } else {
      result.push(...part.split(''));
    }
  }

  return result;
}

export function isPhonemesReady(): boolean {
  return dictionary !== null;
}
