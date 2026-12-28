import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getApiData } from "../../core/api/axiosClient";

export const fetchCycles = createAsyncThunk(
  "cycles/fetchCycles",
  (_, { rejectWithValue }) => getApiData("/cycles", rejectWithValue),
);

const initialState = {
  items: [],
  loading: false,
  error: null,
};

const cycleSlice = createSlice({
  name: "cycles",
  initialState,
  reducers: {
    setCycles: (state, action) => {
      state.items = action.payload;
    },
    addCycle: (state, action) => {
      state.items.push(action.payload);
    },
    removeCycle: (state, action) => {
      state.items = state.items.filter((c) => c.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCycles.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCycles.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchCycles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setCycles, addCycle, removeCycle } = cycleSlice.actions;
export default cycleSlice.reducer;
