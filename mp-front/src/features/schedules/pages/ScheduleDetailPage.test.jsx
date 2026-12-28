import { configureStore } from "@reduxjs/toolkit";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import axiosClient from "../../../core/api/axiosClient";
import { translations } from "../../../core/i18n/translations";
import schedulesReducer, { scheduleQueryKey } from "../schedulesSlice";
import ScheduleDetailPage from "./ScheduleDetailPage";

const labels = translations.en.private;
const activity = {
  id: "activity", startTime: "09:00", endTime: "09:30", title: "Welcome",
  responsible: "Alex", objectives: "", location: "", materials: "", development: "",
  closure: "", resources: "", summary: "",
};

const renderProgram = (capabilities) => {
  const schedule = {
    id: "program", cycleId: "cycle", date: "2026-12-20", emphasis: "", dayGoals: [],
    activities: [activity], capabilities,
  };
  const store = configureStore({
    reducer: { schedules: schedulesReducer },
    preloadedState: { schedules: {
      lists: {}, details: { [scheduleQueryKey("program")]: { status: "ready", data: schedule } }, revision: 0,
    } },
  });

  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/cycles/cycle/schedules/program"]}>
        <Routes>
          <Route path="/cycles/:cycleId/schedules/:scheduleId" element={<ScheduleDetailPage labels={labels} language="en" />} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  return schedule;
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test("saves the latest typed activity values before debounce and keeps the draft on rejection", async () => {
  const save = vi.spyOn(axiosClient, "put").mockRejectedValue({ response: { status: 403 } });
  renderProgram({ editProgram: true, editActivity: true });
  fireEvent.click(screen.getByRole("button", { name: labels.editActivity }));
  const title = screen.getByLabelText(labels.fields.title);
  fireEvent.change(title, { target: { value: "New welcome" } });
  fireEvent.click(screen.getByRole("button", { name: labels.save }));

  await waitFor(() => expect(save.mock.calls[0]?.[1].activities[0].title).toBe("New welcome"));
  await screen.findByRole("alert");
  expect(title.value).toBe("New welcome");
});

test("shows a protagonist the activity and feedback in read-only mode", async () => {
  vi.spyOn(axiosClient, "get").mockResolvedValue({ data: [
    { id: "comment", body: "Welcome feedback", createdAt: "2026-12-20T12:00:00Z" },
  ] });
  renderProgram({ readFeedback: true });
  fireEvent.click(screen.getByRole("button", { name: labels.viewActivity }));
  await screen.findByText("Welcome feedback");
  expect(screen.queryByRole("button", { name: labels.comment })).toBeNull();
  expect(screen.queryByRole("button", { name: labels.save })).toBeNull();
  expect(screen.getByLabelText(labels.activityDate).readOnly).toBe(true);
});
