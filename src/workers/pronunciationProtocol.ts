/** Result of a pronunciation evaluation */
export interface EvaluationResult {
  /** Expected word */
  expected: string;
  /** Word that was actually spoken (as transcribed) */
  spoken: string;
  /** Pronunciation score from 0 to 100 */
  score: number;
}

/** Request from main thread to worker to initialize the model */
export interface InitRequest {
  type: "init";
  id: string;
}

/** Request from main thread to worker to evaluate speech */
export interface EvaluateRequest {
  type: "evaluate";
  id: string;
  /** Decoded audio at 16kHz mono */
  audioData: Float32Array;
  /** The word the user was supposed to say */
  expectedWord: string;
}

/** Union of all request types the worker accepts */
export type WorkerRequest = InitRequest | EvaluateRequest;

/** Response when model init succeeds */
export interface InitSuccessResponse {
  type: "initSuccess";
  id: string;
}

/** Response when model init fails */
export interface InitErrorResponse {
  type: "initError";
  id: string;
  message: string;
}

/** Response when evaluation succeeds */
export interface EvaluateSuccessResponse {
  type: "evaluateSuccess";
  id: string;
  result: EvaluationResult;
}

/** Response when evaluation fails */
export interface EvaluateErrorResponse {
  type: "evaluateError";
  id: string;
  message: string;
}

/** Union of all response types the worker sends */
export type WorkerResponse =
  | InitSuccessResponse
  | InitErrorResponse
  | EvaluateSuccessResponse
  | EvaluateErrorResponse;
