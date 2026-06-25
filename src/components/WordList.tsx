import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import type { Word } from "@/types";
import { WordCard } from "@/components/WordCard";
import { useAppSelector } from "@/hooks/useRedux";
import { Button } from "@/components/ui/button";

const BATCH_SIZE = 50;

const CEFR_LEVELS = ["a1", "a2", "b1", "b2", "c1", "c2"];

export function WordList({ searchQuery }: { searchQuery: string }) {
  const [words, setWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [selectedLevels, setSelectedLevels] = useState<Set<string>>(new Set());
  const loaderRef = useRef<HTMLDivElement>(null);
  const learnedCount = useAppSelector((s) =>
    Object.values(s.progress.pronunciationScores).filter((score) => score > 79).length
  );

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
    return words.filter((w) => {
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
      return true;
    });
  }, [words, searchQuery, selectedLevels]);

  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [searchQuery, selectedLevels]);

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
      <div className="flex items-center gap-2 flex-wrap mb-2">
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
        {selectedLevels.size > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setSelectedLevels(new Set())}>
            Clear filters
          </Button>
        )}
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
