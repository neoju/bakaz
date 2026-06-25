import { UsernameDialog } from "@/components/UsernameDialog";
import { WordList } from "@/components/WordList";
import { useAppSelector } from "@/hooks/useRedux";

function App() {
  const user = useAppSelector((s) => s.user);
  const learnedCount = useAppSelector((s) => s.progress.learnedWords.length);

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
