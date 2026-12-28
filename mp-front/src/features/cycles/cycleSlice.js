import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosClient, { apiStatus } from "../../core/api/axiosClient";
import { resetPrivateData } from "../auth/authSlice";

export const fetchCycles = createAsyncThunk(
  "cycles/fetchCycles",
  async (_, { signal, rejectWithValue }) => {
    try {
      const { data } = await axiosClient.get("/cycles", { signal });
      return data;
    } catch (error) {
      return rejectWithValue(apiStatus(error));
    }
  },
  {
    condition: (scope, { getState }) =>
      !["pending", "ready"].includes(getState().cycles.byScope[scope]?.status),
  },
);

const cycleSlice = createSlice({
  name: "cycles",
  initialState: { revision: 0, byScope: {} },
  reducers: {
    saveCycle: (state, { payload: { scope, revision, cycle } }) => {
      const entry = state.byScope[scope];
      if (state.revision !== revision || entry?.status !== "ready") return;
      const position = entry.items.findIndex((item) => item.id === cycle.id);
      if (position < 0) entry.items.push(cycle);
      else entry.items[position] = cycle;
    },
    removeCycle: (state, { payload: { scope, revision, id } }) => {
      const entry = state.byScope[scope];
      if (state.revision !== revision || entry?.status !== "ready") return;
      entry.items = entry.items.filter((item) => item.id !== id);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(resetPrivateData, (state) => ({ revision: state.revision + 1, byScope: {} }))
      .addCase(fetchCycles.pending, (state, { meta }) => {
        state.byScope[meta.arg] = { status: "pending", requestId: meta.requestId };
      })
      .addCase(fetchCycles.fulfilled, (state, { meta, payload }) => {
        if (state.byScope[meta.arg]?.requestId !== meta.requestId) return;
        state.byScope[meta.arg] = { status: "ready", items: payload };
      })
      .addCase(fetchCycles.rejected, (state, { meta, payload }) => {
        if (state.byScope[meta.arg]?.requestId !== meta.requestId) return;
        state.byScope[meta.arg] = { status: "error", error: payload ?? 0 };
      });
  },
});

export const { saveCycle, removeCycle } = cycleSlice.actions;
export default cycleSlice.reducer;
