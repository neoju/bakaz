import PronunciationWorker from "@/workers/pronunciation.worker?worker";
import type {
  EvaluationResult,
  WorkerResponse,
} from "@/workers/pronunciationProtocol";

export type { EvaluationResult };

class PronunciationTester {
  private worker: Worker | null = null;
  private initPromise: Promise<void> | null = null;
  private pending = new Map<
    string,
    {
      resolve: (value: unknown) => void;
      reject: (reason: Error) => void;
    }
  >();
  private messageHandler: ((e: MessageEvent) => void) | null = null;

  private ensureHandler(): void {
    if (this.messageHandler || !this.worker) {
      return;
    }

    this.messageHandler = (e: MessageEvent) => {
      const data = e.data as WorkerResponse & { id: string };
      const pending = this.pending.get(data.id);
      if (!pending) {
        return;
      }

      this.pending.delete(data.id);

      if (data.type === "initSuccess") {
        pending.resolve(undefined);
      } else if (data.type === "evaluateSuccess") {
        pending.resolve(data.result);
      } else if (
        data.type === "initError" ||
        data.type === "evaluateError"
      ) {
        pending.reject(new Error(data.message));
      }
    };

    this.worker.addEventListener("message", this.messageHandler);
  }

  /**
   * Lazily initialize the pronunciation worker and model.
   * Safe to call multiple times; subsequent calls are no-ops once loaded.
   * @throws Error if worker initialization fails
   */
  async init(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }
    if (this.worker) {
      return;
    }

    this.initPromise = new Promise((resolve, reject) => {
      this.worker = new PronunciationWorker();
      this.ensureHandler();

      const id = "init";
      this.pending.set(id, {
        resolve: resolve as (value: unknown) => void,
        reject,
      });
      this.worker.postMessage({ type: "init", id });
    });

    return this.initPromise;
  }

  /**
   * Evaluate spoken audio against an expected word.
   * @param userAudioBlob - Recorded audio from the user
   * @param expectedWord - The word the user was supposed to say
   * @returns Evaluation result with expected word, spoken word, and score
   * @throws Error if worker is not initialized or audio processing fails
   */
  async evaluateSpeech(
    userAudioBlob: Blob,
    expectedWord: string,
  ): Promise<EvaluationResult> {
    if (!this.worker) {
      throw new Error(
        "PronunciationTester is not initialized. Call init() first.",
      );
    }

    const arrayBuffer = await userAudioBlob.arrayBuffer();
    const audioContext = new AudioContext({ sampleRate: 16000 });
    let audioData: Float32Array;
    try {
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      audioData = audioBuffer.getChannelData(0);
    } catch (error) {
      throw new Error(
        `Failed to decode audio: ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      await audioContext.close();
    }

    return new Promise((resolve, reject) => {
      const id = `${Date.now()}-${Math.random()}`;
      this.pending.set(id, {
        resolve: resolve as (value: unknown) => void,
        reject,
      });
      this.worker!.postMessage(
        { type: "evaluate", id, audioData, expectedWord },
        [audioData.buffer],
      );
    }) as Promise<EvaluationResult>;
  }
}

/** Singleton instance of the pronunciation tester */
export const pronunciationTester = new PronunciationTester();
