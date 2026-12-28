import { configureStore } from "@reduxjs/toolkit";
import cyclesReducer from "../features/cycles/cycleSlice";
import schedulesReducer from "../features/schedules/schedulesSlice";

export const store = configureStore({
  reducer: {
    cycles: cyclesReducer,
    schedules: schedulesReducer,
  },
});

export default store;
