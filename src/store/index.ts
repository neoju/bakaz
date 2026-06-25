import { configureStore } from "@reduxjs/toolkit";
import { userReducer } from "./userSlice";
import { progressReducer } from "./progressSlice";

const STORAGE_KEY = "eng3k_state";

function loadState(): { user: { username: string | null; isFirstVisit: boolean }; progress: { learnedWords: number[] } } | undefined {
  try {
    const serialized = localStorage.getItem(STORAGE_KEY);
    if (serialized === null) return undefined;
    return JSON.parse(serialized);
  } catch {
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
  } catch {
    // ignore write errors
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
