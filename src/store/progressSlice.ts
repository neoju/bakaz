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
    recordPronunciationScore(state, action: PayloadAction<{ wordId: number; score: number }>) {
      const { wordId, score } = action.payload;
      const currentScore = state.pronunciationScores[wordId];
      if (currentScore === undefined || score > currentScore) {
        state.pronunciationScores[wordId] = score;
      }
    },
  },
});

export const { recordPronunciationScore } = progressSlice.actions;
export const progressReducer = progressSlice.reducer;
