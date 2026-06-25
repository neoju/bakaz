import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ProgressState } from "@/types";

const initialState: ProgressState = {
  learnedWords: [],
  pronunciationScores: {},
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
    recordPronunciationScore(state, action: PayloadAction<{ index: number; score: number }>) {
      const { index, score } = action.payload;
      const currentScore = state.pronunciationScores[index];
      if (currentScore === undefined || score > currentScore) {
        state.pronunciationScores[index] = score;
        if (score > 80 && !state.learnedWords.includes(index)) {
          state.learnedWords.push(index);
        }
      }
    },
  },
});

export const { toggleLearned, recordPronunciationScore } = progressSlice.actions;
export const progressReducer = progressSlice.reducer;
