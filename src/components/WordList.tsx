import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import type { Word } from "@/types";
import { WordCard } from "@/components/WordCard";
import { useAppSelector } from "@/hooks/useRedux";
import { Button } from "@/components/ui/button";
import { Shuffle, BookOpenCheck } from "lucide-react";

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

const BATCH_SIZE = 50;

const CEFR_LEVELS = ["a1", "a2", "b1", "b2", "c1", "c2"];

export function WordList({ searchQuery }: { searchQuery: string }) {
  const [words, setWords] = useState<Word[]>([]);
  const [shuffledWords, setShuffledWords] = useState<Word[]>([]);
  const [hideLearned, setHideLearned] = useState(false);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [selectedLevels, setSelectedLevels] = useState<Set<string>>(new Set());
  const loaderRef = useRef<HTMLDivElement>(null);

  const pronunciationScores = useAppSelector((s) => s.progress.pronunciationScores);
  const learnedCount = Object.values(pronunciationScores).filter((score) => score > 79).length;

  // Lazy load words.json from public folder
  useEffect(() => {
    fetch("/words.json")
      .then((res) => res.json())
      .then((data: Word[]) => {
        setWords(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load words.json:", err);
        setLoading(false);
      });
  }, []);

  const filteredWords = useMemo(() => {
    const baseWords = shuffledWords.length ? shuffledWords : words;
    return baseWords.filter((w) => {
      if (searchQuery.trim()) {
        try {
          const regex = new RegExp(searchQuery.trim(), "i");
          if (!regex.test(w.word)) return false;
        } catch {
          if (!w.word.toLowerCase().includes(searchQuery.trim().toLowerCase())) return false;
        }
      }
      if (selectedLevels.size > 0 && w.cefr && !selectedLevels.has(w.cefr.toLowerCase())) {
        return false;
      }
      if (hideLearned) {
        const score = pronunciationScores[w.id];
        if ((score ?? 0) > 79) return false;
      }
      return true;
    });
  }, [words, shuffledWords, searchQuery, selectedLevels, hideLearned, pronunciationScores]);

  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [searchQuery, selectedLevels, hideLearned]);

  const loadMore = useCallback(() => {
    setVisibleCount((prev) => Math.min(prev + BATCH_SIZE, filteredWords.length));
  }, [filteredWords.length]);

  useEffect(() => {
    const loader = loaderRef.current;
    if (!loader) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: "400px" }
    );

    observer.observe(loader);
    return () => observer.disconnect();
  }, [loadMore]);

  const visibleWords = filteredWords.slice(0, visibleCount);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
        Loading words...
      </div>
    );
  }

  const toggleLevel = (level: string) => {
    const next = new Set(selectedLevels);
    if (next.has(level)) {
      next.delete(level);
    } else {
      next.add(level);
    }
    setSelectedLevels(next);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 flex-wrap mb-2 **:hover:cursor-pointer">
        {CEFR_LEVELS.map((lvl) => (
          <Button
            key={lvl}
            variant={selectedLevels.has(lvl) ? "default" : "outline"}
            size="sm"
            onClick={() => toggleLevel(lvl)}
          >
            {lvl.toUpperCase()}
          </Button>
        ))}
        <Button
          variant={hideLearned ? "outline" : "default"}
          size="sm"
          onClick={() => setHideLearned(!hideLearned)}
          title="Hide Learned"
        >
          <BookOpenCheck className="w-4 h-4 mr-2" />
          Learned
        </Button>
        {selectedLevels.size > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setSelectedLevels(new Set())}>
            Clear filters
          </Button>
        )}

        <div className="flex justify-end grow-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShuffledWords(shuffleArray(words))}
            title="Shuffle words"
          >
            <Shuffle className="w-4 h-4" />
          </Button>
        </div>

      </div>

      <div className="flex items-center justify-between px-1">
        <p className="text-sm text-muted-foreground">
          {learnedCount} of {filteredWords.length} words learned
        </p>
        <p className="text-sm text-muted-foreground">
          Showing {Math.min(visibleCount, filteredWords.length)} of {filteredWords.length}
        </p>
      </div>

      {visibleWords.map((word) => (
        <WordCard key={word.id} word={word} />
      ))}

      {visibleCount < filteredWords.length && (
        <div
          ref={loaderRef}
          className="flex items-center justify-center py-8 text-sm text-muted-foreground"
        >
          Loading more words...
        </div>
      )}
    </div>
  );
}
