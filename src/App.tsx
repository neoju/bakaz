import { useState, useEffect, useRef } from "react";
import { UsernameDialog } from "@/components/UsernameDialog";
import { WordList } from "@/components/WordList";
import { useAppSelector } from "@/hooks/useRedux";
import { initPhonemes } from "@/lib/phonemes";
import { pronunciationTester } from "@/lib/pronunciation";

function App() {
  const user = useAppSelector((s) => s.user);
  const learnedCount = useAppSelector((s) => s.progress.learnedWords.length);
  const [initState, setInitState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const hasInitiated = useRef(false);

  useEffect(() => {
    if (user.isFirstVisit || hasInitiated.current) return;

    hasInitiated.current = true;
    setInitState("loading");

    Promise.all([initPhonemes(), pronunciationTester.init()])
      .then(() => setInitState("ready"))
      .catch((err) => {
        console.error("Pronunciation initialization failed:", err);
        setInitState("error");
      });
  }, [user.isFirstVisit]);

  return (
    <div className="min-h-screen bg-background">
      <UsernameDialog open={user.isFirstVisit} />

      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto max-w-2xl px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold">Eng3K</h1>
            {user.username && (
              <p className="text-xs text-muted-foreground">
                Hi, {user.username}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="text-sm font-medium">{learnedCount} learned</p>
            <p className="text-xs text-muted-foreground">of 3,000 words</p>
            <div className="mt-1 flex items-center justify-end gap-1.5 min-h-[14px]">
              {initState === "loading" && (
                <>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    Loading pronunciation model...
                  </span>
                </>
              )}
              {initState === "ready" && (
                <>
                  <span className="h-2 w-2 rounded-full bg-green-500" />
                  <span className="text-[10px] text-muted-foreground">
                    Pronunciation ready
                  </span>
                </>
              )}
              {initState === "error" && (
                <>
                  <span className="h-2 w-2 rounded-full bg-red-500" />
                  <span className="text-[10px] text-muted-foreground">
                    Model error
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6">
        {!user.isFirstVisit && <WordList />}
      </main>
    </div>
  );
}

export default App;
