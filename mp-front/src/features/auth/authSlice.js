import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  user: null,
  token: null,
  onboardingData: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser: (state, action) => {
      state.user = action.payload;
    },
    setToken: (state, action) => {
      state.token = action.payload;
    },
    setOnboardingData: (state, action) => {
      state.onboardingData = action.payload;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.onboardingData = null;
    },
  },
});

export const { setUser, setToken, setOnboardingData, logout } =
  authSlice.actions;
export default authSlice.reducer;
