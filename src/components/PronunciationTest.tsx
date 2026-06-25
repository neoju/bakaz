import { Loader2, Mic, MicOff, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAppDispatch } from "@/hooks/useRedux";
import { initPhonemes, isPhonemesReady } from "@/lib/phonemes";
import {
  type EvaluationResult,
  pronunciationTester,
} from "@/lib/pronunciation";
import { cn } from "@/lib/utils";
import { recordPronunciationScore } from "@/store/progressSlice";
import type { Word } from "@/types";

interface PronunciationTestProps {
  word: Word;
  wordId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PronunciationTest({
  word,
  wordId,
  open,
  onOpenChange,
}: PronunciationTestProps) {
  const dispatch = useAppDispatch();

  const [modelReady, setModelReady] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EvaluationResult | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingTimeoutRef = useRef<number | null>(null);
  const cancelledRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const stopRecording = useCallback(() => {
    if (recordingTimeoutRef.current) {
      window.clearTimeout(recordingTimeoutRef.current);
      recordingTimeoutRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      mediaRecorderRef.current.stop();
    }
    if (mediaRecorderRef.current?.stream) {
      mediaRecorderRef.current.stream.getTracks().forEach((track) => {
        track.stop();
      });
    }
    setIsRecording(false);
  }, []);

  // Initialize model when dialog opens
  useEffect(() => {
    if (open && !modelReady && !isInitializing) {
      const init = async () => {
        if (mountedRef.current) {
          setIsInitializing(true);
        }
        try {
          await Promise.all([
            pronunciationTester.init(),
            !isPhonemesReady() ? initPhonemes() : Promise.resolve(),
          ]);
          if (mountedRef.current) {
            setModelReady(true);
          }
        } catch (err) {
          if (mountedRef.current) {
            setError(
              err instanceof Error ? err.message : "Failed to load speech model",
            );
          }
        } finally {
          if (mountedRef.current) {
            setIsInitializing(false);
          }
        }
      };
      init();
    }
  }, [open, modelReady, isInitializing]);

  // Clean up on unmount or dialog close
  useEffect(() => {
    if (!open) {
      cancelledRef.current = true;
      stopRecording();
      setResult(null);
      setError(null);
    }
    return () => {
      cancelledRef.current = true;
      stopRecording();
    };
  }, [open, stopRecording]);

  useEffect(() => {
    if (result?.score === 100) {
      const timer = setTimeout(() => {
        onOpenChange(false);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [result, onOpenChange]);

  const startRecording = async () => {
    setError(null);
    setResult(null);
    const chunks: Blob[] = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      cancelledRef.current = false;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      mediaRecorder.onerror = () => {
        if (mediaRecorder.state === "recording") {
          mediaRecorder.stop();
        }
        stream.getTracks().forEach((track) => track.stop());
        if (recordingTimeoutRef.current) {
          window.clearTimeout(recordingTimeoutRef.current);
          recordingTimeoutRef.current = null;
        }
        cancelledRef.current = true;
        if (mountedRef.current) {
          setIsRecording(false);
          setError("Recording failed. Please try again.");
        }
      };

      mediaRecorder.onstop = async () => {
        if (cancelledRef.current) {
          return;
        }
        const audioBlob = new Blob(chunks, {
          type: "audio/webm",
        });
        if (mountedRef.current) {
          setIsTranscribing(true);
        }
        try {
          const evalResult = await pronunciationTester.evaluateSpeech(
            audioBlob,
            word.word,
          );
          if (mountedRef.current) {
            setResult(evalResult);
            dispatch(
              recordPronunciationScore({
                wordId,
                score: evalResult.score,
              }),
            );
          }
        } catch (err) {
          if (mountedRef.current) {
            setError(
              err instanceof Error ? err.message : "Failed to transcribe audio",
            );
          }
        } finally {
          if (mountedRef.current) {
            setIsTranscribing(false);
          }
        }
      };

      mediaRecorder.start();
      setIsRecording(true);

      // Auto-stop after 5 seconds
      recordingTimeoutRef.current = window.setTimeout(() => {
        stopRecording();
      }, 5000);
    } catch (err) {
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setError(
          "Microphone access denied. Please allow microphone permissions.",
        );
      } else {
        setError("Could not access microphone.");
      }
    }
  };

  const handleRecordClick = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "bg-green-100 text-green-800 border-green-200";
    if (score >= 50) return "bg-yellow-100 text-yellow-800 border-yellow-200";
    return "bg-red-100 text-red-800 border-red-200";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex flex-col items-center gap-6 p-8 sm:max-w-md">
        <DialogHeader className="items-center w-full text-center">
          <DialogTitle className="text-2xl font-bold">
            Pronunciation Test
          </DialogTitle>
          <DialogDescription className="sr-only">
            Test your pronunciation for the word {word.word}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-2 mb-2">
          <h2 className="text-4xl font-bold text-primary">{word.word}</h2>
          <span className="px-3 py-1 font-mono text-xl rounded-md text-muted-foreground bg-muted">
            {word.phonetic}
          </span>
        </div>

        {!modelReady && !error ? (
          <div className="flex flex-col items-center justify-center gap-3 py-8 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin" />
            <p>Loading speech model...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-4 text-center">
            <p className="font-medium text-destructive">{error}</p>
            <Button variant="outline" onClick={() => setError(null)}>
              Try Again
            </Button>
          </div>
        ) : isTranscribing ? (
          <div className="flex flex-col items-center justify-center gap-3 py-8 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin" />
            <p>Analyzing pronunciation...</p>
          </div>
        ) : result ? (
          <div className="flex flex-col items-center w-full gap-6">
            <div className="flex flex-col items-center gap-2">
              <span className="text-sm text-muted-foreground">Score</span>
              <Badge
                variant="outline"
                className={cn(
                  "px-4 py-2 text-3xl border-2",
                  getScoreColor(result.score),
                )}
              >
                {result.score}%
              </Badge>
            </div>

            <div className="flex flex-col w-full gap-2 p-4 text-sm text-center rounded-lg bg-muted/50">
              <div className="flex items-center justify-between pb-2 border-b border-border/50">
                <span className="text-muted-foreground">Expected:</span>
                <span className="font-medium text-foreground">
                  {result.expected}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-muted-foreground">You said:</span>
                <span
                  className={cn(
                    "font-medium",
                    result.spoken === ""
                      ? "italic text-muted-foreground"
                      : "text-foreground",
                  )}
                >
                  {result.spoken || "(nothing detected)"}
                </span>
              </div>
            </div>

            <Button
              onClick={startRecording}
              className="w-full gap-2 mt-2"
              size="lg"
            >
              <RotateCcw className="w-4 h-4" />
              Try Again
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-6 py-4">
            <Button
              variant="outline"
              size="icon"
              className={cn(
                "w-32 h-32 transition-all duration-200 border-4 rounded-full",
                isRecording
                  ? "border-red-500 bg-red-50 hover:bg-red-100 animate-pulse shadow-[0_0_30px_rgba(239,68,68,0.4)]"
                  : "shadow-lg border-primary/20 hover:border-primary/50 hover:bg-primary/5",
              )}
              onClick={handleRecordClick}
              aria-label={isRecording ? "Stop recording" : "Start recording"}
            >
              {isRecording ? (
                <MicOff className="w-12 h-12 text-red-500" />
              ) : (
                <Mic className="w-12 h-12 text-primary" />
              )}
            </Button>
            <p className="h-6 text-sm font-medium text-muted-foreground">
              {isRecording
                ? "Recording... (auto-stops in 5s)"
                : "Tap to record"}
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
