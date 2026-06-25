import { useState, useEffect, useRef, useCallback } from "react";
import type { Word } from "@/types";
import { WordCard } from "@/components/WordCard";
import { useAppSelector } from "@/hooks/useRedux";

const BATCH_SIZE = 50;

export function WordList() {
  const [words, setWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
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

  const loadMore = useCallback(() => {
    setVisibleCount((prev) => Math.min(prev + BATCH_SIZE, words.length));
  }, [words.length]);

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

  const visibleWords = words.slice(0, visibleCount);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
        Loading words...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between px-1">
        <p className="text-sm text-muted-foreground">
          {learnedCount} of {words.length} words learned
        </p>
        <p className="text-sm text-muted-foreground">
          Showing {visibleCount} of {words.length}
        </p>
      </div>

      {visibleWords.map((word) => (
        <WordCard key={word.id} word={word} />
      ))}

      {visibleCount < words.length && (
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
