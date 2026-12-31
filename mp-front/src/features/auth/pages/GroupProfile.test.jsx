import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import axiosClient from "../../../core/api/axiosClient";
import { translations } from "../../../core/i18n/translations";
import GroupProfile, { OfficialEmailForm } from "./GroupProfile";

const labels = translations.en.private;
const group = {
  id: "scout-group",
  name: "Example Scout Group",
  scoutGroupNumber: 42,
  districtNumber: 2,
  zoneName: "Zone 1",
  officialEmail: "group@example.test",
  foundingDate: null,
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test("shows the group's details and an unset foundation date in read-only mode", async () => {
  const load = vi.spyOn(axiosClient, "get").mockResolvedValue({ data: group });
  render(<GroupProfile canEditFoundingDate={false} labels={labels} language="en" />);

  await screen.findByText(group.name);
  expect(load).toHaveBeenCalledWith("/users/me/group", expect.any(Object));
  expect(screen.getByText("42")).toBeTruthy();
  expect(screen.getByText("2")).toBeTruthy();
  expect(screen.getByText("Zone 1")).toBeTruthy();
  expect(screen.getByText(labels.notProvided)).toBeTruthy();
  expect(screen.queryByLabelText(labels.editFoundingDate)).toBeNull();
});

test("the group leader can set and clear the group's foundation date", async () => {
  vi.spyOn(axiosClient, "get").mockResolvedValue({ data: group });
  const patch = vi.spyOn(axiosClient, "patch")
    .mockResolvedValueOnce({ data: { ...group, foundingDate: "1984-02-29" } })
    .mockResolvedValueOnce({ data: group });
  render(<GroupProfile canEditFoundingDate labels={labels} language="en" />);

  const input = await screen.findByLabelText(labels.editFoundingDate);
  fireEvent.change(input, { target: { value: "1984-02-29" } });
  fireEvent.click(screen.getByRole("button", { name: labels.save }));
  await screen.findByText("February 29, 1984");

  fireEvent.click(screen.getByRole("button", { name: labels.clearFoundingDate }));
  await screen.findByText(labels.notProvided);
  expect(patch).toHaveBeenNthCalledWith(1, "/users/me/group/founding-date", { foundingDate: "1984-02-29" });
  expect(patch).toHaveBeenNthCalledWith(2, "/users/me/group/founding-date", { foundingDate: null });
});

test("the administrative form updates only the official email for its group", async () => {
  const officialEmail = "replacement@example.test";
  const onSaved = vi.fn();
  const patch = vi.spyOn(axiosClient, "patch").mockResolvedValue({ data: { ...group, officialEmail } });
  render(<OfficialEmailForm group={group} labels={labels} onSaved={onSaved} />);

  fireEvent.change(screen.getByLabelText(labels.editOfficialEmail), { target: { value: officialEmail } });
  fireEvent.click(screen.getByRole("button", { name: labels.save }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith({ ...group, officialEmail }));
  expect(patch).toHaveBeenCalledWith("/admin/groups/scout-group/official-email", { officialEmail });
});
