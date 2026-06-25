import { pipeline } from "@huggingface/transformers";
import { getPhonemes } from "./phonemes";

/** Result of a pronunciation evaluation */
export interface EvaluationResult {
  /** Expected word */
  expected: string;
  /** Word that was actually spoken (as transcribed) */
  spoken: string;
  /** Pronunciation score from 0 to 100 */
  score: number;
}

/** Singleton class for testing pronunciation via speech transcription and phoneme comparison */
class PronunciationTester {
  private model: Awaited<
    ReturnType<typeof pipeline<"automatic-speech-recognition">>
  > | null = null;

  private initializing = false;

  /**
   * Lazily initialize the Whisper model.
   * Safe to call multiple times; subsequent calls are no-ops once loaded.
   * @throws Error if model loading fails
   */
  async init(): Promise<void> {
    if (this.model) {
      return;
    }
    if (this.initializing) {
      // Wait for the ongoing initialization to complete
      while (this.initializing) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      if (this.model) {
        return;
      }
    }

    this.initializing = true;
    try {

      this.model = await pipeline(
        'automatic-speech-recognition',
        'onnx-community/whisper-base.en',
        {
          device: 'webgpu',
          dtype: 'fp32',
        }
      );
    } catch (error) {
      console.error("Failed to load Whisper model:", error);
      throw new Error(
        `Whisper model initialization failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      this.initializing = false;
    }
  }

  /**
   * Evaluate spoken audio against an expected word.
   * @param userAudioBlob - Recorded audio from the user
   * @param expectedWord - The word the user was supposed to say
   * @returns Evaluation result with expected word, spoken word, and score
   * @throws Error if model is not initialized or audio processing fails
   */
  async evaluateSpeech(
    userAudioBlob: Blob,
    expectedWord: string,
  ): Promise<EvaluationResult> {
    if (!this.model) {
      throw new Error(
        "PronunciationTester is not initialized. Call init() first.",
      );
    }

    let audioData: Float32Array;
    try {
      audioData = await this.parseAudioBlob(userAudioBlob);
    } catch (error) {
      console.error("Audio decoding failed:", error);
      throw new Error(
        `Failed to decode audio: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    let transcription: string;
    try {
      const result = await this.model(audioData, {
        // ── Prevent any cutting at word boundaries ──
        return_timestamps: false,       // ← NO timestamp-based cutting
        force_full_sequences: true,    // ← Force entire audio decode

        // ── Generation: allow enough tokens ──
        max_new_tokens: 512,            // ← More tokens (don't truncate early)
        do_sample: false,              // ← Greedy = more stable
        temperature: 0.0,              // ← No randomization
      });

      transcription =
        typeof result === "string"
          ? result
          : (result as { text: string }).text ?? "";
    } catch (error) {
      console.error("Transcription failed:", error);
      throw new Error(
        `Speech transcription failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    const spoken = this.normalizeTranscription(transcription);
    const expectedPhonemes = this.wordToPhonemes(expectedWord);
    const spokenPhonemes = this.wordToPhonemes(spoken);

    const distance = this.getLevenshteinDistance(expectedPhonemes, spokenPhonemes);
    const maxLength = Math.max(expectedPhonemes.length, spokenPhonemes.length);
    const score = maxLength === 0 ? 100 : Math.max(0, Math.round((1 - distance / maxLength) * 100));

    return {
      expected: expectedWord.toLowerCase().trim(),
      spoken,
      score,
    };
  }

  /**
   * Convert a browser Audio Blob into a 16kHz mono Float32Array.
   * @param audioBlob - The audio Blob to decode
   * @returns Float32Array of audio samples at 16kHz
   */
  async parseAudioBlob(audioBlob: Blob): Promise<Float32Array> {
    const arrayBuffer = await audioBlob.arrayBuffer();
    const audioContext = new AudioContext({ sampleRate: 16000 });

    try {
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      return audioBuffer.getChannelData(0);
    } finally {
      await audioContext.close();
    }
  }

  /**
   * Compute the Levenshtein distance between two arrays.
   * @param arr1 - First array
   * @param arr2 - Second array
   * @returns Minimum number of single-element edits needed to transform arr1 into arr2
   */
  getLevenshteinDistance<T>(arr1: T[], arr2: T[]): number {
    const m = arr1.length;
    const n = arr2.length;

    if (m === 0) return n;
    if (n === 0) return m;

    // Use two rows for O(min(m, n)) space
    const prev = Array.from<number>({ length: n + 1 });
    const curr = Array.from<number>({ length: n + 1 });

    for (let j = 0; j <= n; j++) {
      prev[j] = j;
    }

    for (let i = 1; i <= m; i++) {
      curr[0] = i;
      for (let j = 1; j <= n; j++) {
        const cost = arr1[i - 1] === arr2[j - 1] ? 0 : 1;
        curr[j] = Math.min(
          prev[j] + 1, // deletion
          curr[j - 1] + 1, // insertion
          prev[j - 1] + cost, // substitution
        );
      }
      for (let j = 0; j <= n; j++) {
        prev[j] = curr[j];
      }
    }

    return prev[n];
  }

  /**
   * Convert a word into its phoneme representation.
   * @param word - The word to convert
   * @returns Array of phoneme strings
   */
  wordToPhonemes(word: string): string[] {
    return getPhonemes(word);
  }

  /**
   * Normalize transcribed text by stripping punctuation and lowercasing.
   * @param text - Raw transcription
   * @returns Cleaned lowercase word
   */
  private normalizeTranscription(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, "")
      .trim()
      .split(/\s+/)[0] ?? "";
  }
}

/** Singleton instance of the pronunciation tester */
export const pronunciationTester = new PronunciationTester();
