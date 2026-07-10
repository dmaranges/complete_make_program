import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosClient from "../../core/api/axiosClient";

export const fetchSchedules = createAsyncThunk(
  "schedules/fetchSchedules",
  async (cycleId, { rejectWithValue }) => {
    try {
      const response = await axiosClient.get(`/schedules?cycleId=${cycleId}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  },
);

export const fetchScheduleDetail = createAsyncThunk(
  "schedules/fetchScheduleDetail",
  async (scheduleId, { rejectWithValue }) => {
    try {
      const response = await axiosClient.get(`/schedules/${scheduleId}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  },
);

const initialState = {
  schedules: [],
  currentSchedule: null,
  activeSelectedActivity: null,
  loading: false,
  error: null,
};

const schedulesSlice = createSlice({
  name: "schedules",
  initialState,
  reducers: {
    setSchedules: (state, action) => {
      state.schedules = action.payload;
    },
    setCurrentSchedule: (state, action) => {
      state.currentSchedule = action.payload;
    },
    setActiveSelectedActivity: (state, action) => {
      state.activeSelectedActivity = action.payload;
    },
    updateActivity: (state, action) => {
      if (state.currentSchedule) {
        const activity = state.currentSchedule.activities.find(
          (a) => a.id === action.payload.id,
        );
        if (activity) {
          Object.assign(activity, action.payload);
        }
      }
    },
    addActivity: (state, action) => {
      if (state.currentSchedule) {
        state.currentSchedule.activities.push(action.payload);
      }
    },
    removeActivity: (state, action) => {
      if (state.currentSchedule) {
        state.currentSchedule.activities =
          state.currentSchedule.activities.filter(
            (a) => a.id !== action.payload,
          );
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSchedules.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSchedules.fulfilled, (state, action) => {
        state.loading = false;
        state.schedules = action.payload;
      })
      .addCase(fetchSchedules.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchScheduleDetail.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchScheduleDetail.fulfilled, (state, action) => {
        state.loading = false;
        state.currentSchedule = action.payload;
      })
      .addCase(fetchScheduleDetail.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const {
  setSchedules,
  setCurrentSchedule,
  setActiveSelectedActivity,
  updateActivity,
  addActivity,
  removeActivity,
} = schedulesSlice.actions;
export default schedulesSlice.reducer;
