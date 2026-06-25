/// <reference lib="webworker" />

import { pipeline } from "@huggingface/transformers";
import { getPhonemes, initPhonemes } from "@/lib/phonemes";
import type {
  WorkerRequest,
  InitSuccessResponse,
  InitErrorResponse,
  EvaluateSuccessResponse,
  EvaluateErrorResponse,
  EvaluationResult,
} from "./pronunciationProtocol";

type Model = Awaited<
  ReturnType<typeof pipeline<"automatic-speech-recognition">>
>;

let model: Model | null = null;
let initializing = false;

async function init(): Promise<void> {
  if (model) {
    return;
  }
  if (initializing) {
    while (initializing) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    if (model) {
      return;
    }
  }

  initializing = true;
  try {
    await initPhonemes();
    model = await pipeline(
      "automatic-speech-recognition",
      "onnx-community/whisper-base.en",
      {
        device: "webgpu",
        dtype: "fp32",
      },
    );
  } finally {
    initializing = false;
  }
}

function normalizeTranscription(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, "")
      .trim()
      .split(/\s+/)[0] ?? ""
  );
}

function getLevenshteinDistance<T>(arr1: T[], arr2: T[]): number {
  const m = arr1.length;
  const n = arr2.length;

  if (m === 0) return n;
  if (n === 0) return m;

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
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost,
      );
    }
    for (let j = 0; j <= n; j++) {
      prev[j] = curr[j];
    }
  }

  return prev[n];
}

async function evaluateSpeech(
  audioData: Float32Array,
  expectedWord: string,
): Promise<EvaluationResult> {
  if (!model) {
    throw new Error("Model not initialized");
  }

  const result = await model(audioData, {
    return_timestamps: false,
    force_full_sequences: true,
    max_new_tokens: 512,
    do_sample: false,
    temperature: 0.0,
  });

  const transcription =
    typeof result === "string"
      ? result
      : (result as { text: string }).text ?? "";

  const spoken = normalizeTranscription(transcription);
  const expectedPhonemes = getPhonemes(expectedWord);
  const spokenPhonemes = getPhonemes(spoken);

  const distance = getLevenshteinDistance(expectedPhonemes, spokenPhonemes);
  const maxLength = Math.max(expectedPhonemes.length, spokenPhonemes.length);
  const score =
    maxLength === 0
      ? 100
      : Math.max(0, Math.round((1 - distance / maxLength) * 100));

  return {
    expected: expectedWord.toLowerCase().trim(),
    spoken,
    score,
  };
}

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data;

  if (msg.type === "init") {
    try {
      await init();
      const response: InitSuccessResponse = {
        type: "initSuccess",
        id: msg.id,
      };
      self.postMessage(response);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);
      const response: InitErrorResponse = {
        type: "initError",
        id: msg.id,
        message,
      };
      self.postMessage(response);
    }
  } else if (msg.type === "evaluate") {
    try {
      const result = await evaluateSpeech(msg.audioData, msg.expectedWord);
      const response: EvaluateSuccessResponse = {
        type: "evaluateSuccess",
        id: msg.id,
        result,
      };
      self.postMessage(response);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);
      const response: EvaluateErrorResponse = {
        type: "evaluateError",
        id: msg.id,
        message,
      };
      self.postMessage(response);
    }
  }
};
