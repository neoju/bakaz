import { useState, useCallback } from "react";
import { Volume2, Check, Turtle, Mic } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { speakWord, RAPID_GAP_MS, RESET_DELAY_MS } from "@/lib/tts";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import { toggleLearned } from "@/store/progressSlice";
import type { Word } from "@/types";
import { PronunciationTest } from "@/components/PronunciationTest";

interface WordCardProps {
  word: Word;
  index: number;
}

export function WordCard({ word, index }: WordCardProps) {
  const dispatch = useAppDispatch();
  const isLearned = useAppSelector((s) =>
    s.progress.learnedWords.includes(index)
  );
  const score = useAppSelector((s) => s.progress.pronunciationScores[index]);
  const [cooldownKey, setCooldownKey] = useState(0);
  const [cooldownSpeed, setCooldownSpeed] = useState(0.75);
  const [showCooldown, setShowCooldown] = useState(false);
  const [testOpen, setTestOpen] = useState(false);

  const handleTurtleClick = useCallback(() => {
    const speed = speakWord(word.word, word.audio, "en", 0.75, true);
    setCooldownSpeed(speed);
    setShowCooldown(true);
    setCooldownKey((k) => k + 1);
  }, [word.word, word.audio]);

  const handleCooldownEnd = useCallback(() => {
    setShowCooldown(false);
  }, []);

  const cooldownDuration = cooldownSpeed <= 0.5 ? RESET_DELAY_MS : RAPID_GAP_MS;

  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xs text-muted-foreground font-mono w-8 shrink-0">
              {index + 1}
            </span>
            <h3 className="text-lg font-semibold truncate">{word.word}</h3>
            <span className="text-sm text-muted-foreground shrink-0">
              {word.phonetic}
            </span>
            <Badge variant="outline">{word.partOfSpeech}</Badge>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full h-10 w-10 border border-border"
              onClick={() => speakWord(word.word, word.audio)}
              aria-label={`Pronounce ${word.word}`}
            >
              <Volume2 className="size-5" />
            </Button>
            <div className="relative h-10 w-10">
              {/* Default track */}
              <div className="absolute inset-0 rounded-full border-2 border-border" />
              {/* Progress ring - above button so hover doesn't blur it */}
              {showCooldown && (
                <div
                  key={cooldownKey}
                  className="absolute inset-0 rounded-full z-10 pointer-events-none"
                  style={{
                    background: `conic-gradient(${cooldownSpeed <= 0.5 ? "#a855f7" : "#3b82f6"} var(--progress), transparent 0)`,
                    mask: "radial-gradient(transparent 62%, black 63%)",
                    WebkitMask: "radial-gradient(transparent 62%, black 63%)",
                    animation: `cooldown-progress ${cooldownDuration}ms linear forwards`,
                  }}
                  onAnimationEnd={handleCooldownEnd}
                />
              )}
              {/* Button - transparent on hover so progress ring stays crisp */}
              <Button
                variant="ghost"
                size="icon"
                className="absolute inset-0 h-full w-full rounded-full border border-border hover:bg-transparent"
                onClick={handleTurtleClick}
                aria-label={`Pronounce ${word.word} slowly`}
                title="Slow pronunciation"
              >
                <Turtle className="size-5" />
              </Button>
            </div>
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full h-10 w-10 border border-border"
                onClick={() => setTestOpen(true)}
                aria-label={`Test pronunciation of ${word.word}`}
              >
                <Mic className="size-5" />
              </Button>
              {score !== undefined && (
                <span
                  className={cn(
                    "absolute top-0 right-0 w-2 h-2 rounded-full border border-background",
                    score >= 80
                      ? "bg-green-500"
                      : score >= 50
                      ? "bg-yellow-500"
                      : "bg-red-500"
                  )}
                />
              )}
            </div>
            <Button
              variant="outline"
              size="icon"
              className={cn(
                "rounded-full h-10 w-10",
                isLearned && "border-green-500 text-green-600 hover:bg-green-50 hover:text-green-700"
              )}
              onClick={() => dispatch(toggleLearned(index))}
              aria-label={isLearned ? "Mark as unlearned" : "Mark as learned"}
            >
              <Check className="size-5" />
            </Button>
          </div>
        </div>

        <p className="text-sm leading-relaxed">{word.definition}</p>

        {word.example && (
          <div className="flex flex-col gap-1">
            <p
              className="text-sm text-muted-foreground italic pl-3 border-l-2 border-border"
            >
              {word.example}
            </p>
          </div>
        )}
      </CardContent>

      {testOpen && (
        <PronunciationTest
          word={word}
          wordIndex={index}
          open={testOpen}
          onOpenChange={setTestOpen}
        />
      )}

      <style>{`
        @property --progress {
          syntax: '<percentage>';
          initial-value: 0%;
          inherits: false;
        }
        @keyframes cooldown-progress {
          from { --progress: 0%; }
          to { --progress: 100%; }
        }
      `}</style>
    </Card>
  );
}
