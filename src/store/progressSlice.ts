import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ProgressState } from "@/types";

const initialState: ProgressState = {
  learnedWords: [],
};

const progressSlice = createSlice({
  name: "progress",
  initialState,
  reducers: {
    toggleLearned(state, action: PayloadAction<number>) {
      const idx = action.payload;
      const pos = state.learnedWords.indexOf(idx);
      if (pos === -1) {
        state.learnedWords.push(idx);
      } else {
        state.learnedWords.splice(pos, 1);
      }
    },
  },
});

export const { toggleLearned } = progressSlice.actions;
export const progressReducer = progressSlice.reducer;
