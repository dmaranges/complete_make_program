import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice";
import cyclesReducer from "../features/cycles/cycleSlice";
import schedulesReducer from "../features/schedules/schedulesSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cycles: cyclesReducer,
    schedules: schedulesReducer,
  },
});

export default store;
