import { configureStore } from "@reduxjs/toolkit";
import { userReducer } from "./userSlice";
import { progressReducer } from "./progressSlice";

const STORAGE_KEY = "eng3k_state";

function loadState(): { user: { username: string | null; isFirstVisit: boolean }; progress: { learnedWords: number[]; pronunciationScores: Record<number, number> } } | undefined {
  try {
    const serialized = localStorage.getItem(STORAGE_KEY);
    if (serialized === null) return undefined;
    const parsed = JSON.parse(serialized);
    if (parsed && parsed.progress && !parsed.progress.pronunciationScores) {
      parsed.progress.pronunciationScores = {};
    }
    return parsed;
  } catch (err) {
    console.error("Failed to load state from localStorage:", err);
    return undefined;
  }
}

function saveState(state: RootState) {
  try {
    const serialized = JSON.stringify({
      user: state.user,
      progress: state.progress,
    });
    localStorage.setItem(STORAGE_KEY, serialized);
  } catch (err) {
    console.error("Failed to save state to localStorage:", err);
  }
}

const preloadedState = loadState();

export const store = configureStore({
  reducer: {
    user: userReducer,
    progress: progressReducer,
  },
  preloadedState,
});

store.subscribe(() => {
  saveState(store.getState());
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
