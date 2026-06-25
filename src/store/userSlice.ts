import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { UserState } from "@/types";

const initialState: UserState = {
  username: null,
  isFirstVisit: true,
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUsername(state, action: PayloadAction<string>) {
      state.username = action.payload;
      state.isFirstVisit = false;
    },
  },
});

export const { setUsername } = userSlice.actions;
export const userReducer = userSlice.reducer;
