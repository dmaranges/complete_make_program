import { createAsyncThunk, createSlice, isAnyOf } from "@reduxjs/toolkit";
import axiosClient, { apiStatus } from "../../core/api/axiosClient";
import { resetPrivateData } from "../auth/authSlice";
import { removeCycle } from "../cycles/cycleSlice";

export const activityFields = [
  "title", "startTime", "endTime", "responsible", "objectives", "location",
  "materials", "development", "closure", "resources", "summary",
];

export const scheduleQueryKey = (id) => "resource:" + id;

const scheduleQuery = (kind, request) => createAsyncThunk(
  "schedules/" + kind,
  async (id, { signal, rejectWithValue }) => {
    try {
      const { data } = await request(id, signal);
      return data;
    } catch (error) {
      return rejectWithValue(apiStatus(error));
    }
  },
  {
    condition: (id, { getState }) =>
      !["pending", "ready"].includes(getState().schedules[kind][scheduleQueryKey(id)]?.status),
  },
);

export const fetchSchedules = scheduleQuery("lists", (cycleId, signal) =>
  axiosClient.get("/schedules", { signal, params: { cycleId } }),
);

export const fetchScheduleDetail = scheduleQuery("details", (id, signal) =>
  axiosClient.get("/schedules/" + encodeURIComponent(id), { signal }),
);

const queryEntries = (state, actionType) => actionType.startsWith("schedules/lists/")
  ? state.lists
  : state.details;

const schedulesSlice = createSlice({
  name: "schedules",
  initialState: { revision: 0, lists: {}, details: {} },
  reducers: {
    saveSchedule: (state, { payload: { revision, schedule } }) => {
      if (state.revision !== revision) return;
      const { id, cycleId, date, activities } = schedule;
      state.details[scheduleQueryKey(id)] = { status: "ready", data: schedule };
      const cycleKey = scheduleQueryKey(cycleId);
      const entry = state.lists[cycleKey];
      const summary = { id, cycleId, date, activityCount: activities.length };
      if (entry?.status !== "ready") {
        delete state.lists[cycleKey];
        return;
      }
      const index = entry.data.findIndex((item) => item.id === id);
      if (index < 0) entry.data.push(summary);
      else entry.data[index] = summary;
      entry.data.sort((left, right) => left.date.localeCompare(right.date));
    },
    removeSchedule: (state, { payload: { revision, cycleId, id } }) => {
      if (state.revision !== revision) return;
      delete state.details[scheduleQueryKey(id)];
      const cycleKey = scheduleQueryKey(cycleId);
      const entry = state.lists[cycleKey];
      if (entry?.status === "ready") entry.data = entry.data.filter((item) => item.id !== id);
      else delete state.lists[cycleKey];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(resetPrivateData, (state) => ({ revision: state.revision + 1, lists: {}, details: {} }))
      .addCase(removeCycle, (state, { payload: { revision, id } }) => {
        if (state.revision === revision) delete state.lists[scheduleQueryKey(id)];
      })
      .addMatcher(isAnyOf(fetchSchedules.pending, fetchScheduleDetail.pending), (state, { meta, type }) => {
        queryEntries(state, type)[scheduleQueryKey(meta.arg)] = { status: "pending", requestId: meta.requestId };
      })
      .addMatcher(isAnyOf(fetchSchedules.fulfilled, fetchScheduleDetail.fulfilled), (state, { meta, payload, type }) => {
        const entries = queryEntries(state, type);
        const key = scheduleQueryKey(meta.arg);
        if (entries[key]?.requestId !== meta.requestId) return;
        entries[key] = { status: "ready", data: payload };
      })
      .addMatcher(isAnyOf(fetchSchedules.rejected, fetchScheduleDetail.rejected), (state, { meta, payload, type }) => {
        const entries = queryEntries(state, type);
        const key = scheduleQueryKey(meta.arg);
        if (entries[key]?.requestId !== meta.requestId) return;
        entries[key] = { status: "error", error: payload ?? 0 };
      });
  },
});

export const { saveSchedule, removeSchedule } = schedulesSlice.actions;
export default schedulesSlice.reducer;
