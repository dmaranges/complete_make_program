import { useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import axiosClient from "../../../core/api/axiosClient";
import AuthContext from "../../../core/context/AuthContext";
import { translations } from "../../../core/i18n/translations";
import ProfilePage from "./ProfilePage";

const labels = translations.en.private;
const profile = {
  id: "account",
  email: "member@example.com",
  fullName: "Test Member",
  role: null,
  scoutGroupNumber: null,
  branchId: null,
};
const refreshProfile = async () => true;
const group = {
  id: "group",
  name: "Test Scout Group",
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

test("accepts an addressed invitation and displays the activated role", async () => {
  const invitation = {
    id: "invite",
    role: "EDUCATOR",
    scoutGroupNumber: 42,
    groupName: "Make Program",
    branchName: "Scouts",
  };
  const responses = {
    "/users/me/invitations": [invitation],
    "/users/me/branches": [{ id: "scouts", name: "Scouts" }],
    "/users/me/group": group,
  };
  vi.spyOn(axiosClient, "get").mockImplementation(async (path) => ({ data: responses[path] }));
  const accept = vi.fn();

  /**
   * Supplies a signed-in test account that applies the accepted assignment.
   * @returns {import("react").ReactElement}
   */
  const Account = () => {
    const [user, setUser] = useState(profile);
    const acceptInvitation = async (id) => {
      accept(id);
      setUser({ ...profile, role: "EDUCATOR", branchId: "scouts", scoutGroupNumber: 42 });
      return true;
    };
    return (
      <AuthContext.Provider value={{ user, acceptInvitation, refreshProfile }}>
        <ProfilePage labels={labels} />
      </AuthContext.Provider>
    );
  };

  render(<MemoryRouter><Account /></MemoryRouter>);
  const button = await screen.findByRole("button", { name: labels.accept });
  expect(screen.getByText(labels.noRole)).toBeTruthy();
  fireEvent.click(button);
  await waitFor(() => expect(accept).toHaveBeenCalledWith("invite"));
  await screen.findByText(labels.noInvitations);
  await screen.findByText(group.name);
  expect(screen.getByText(labels.roles.EDUCATOR)).toBeTruthy();
  expect(screen.queryByText(labels.manageMembers)).toBeNull();
});

test("offers a group leader only the branches returned for their group and promotion for educators", async () => {
  const directory = {
    "/users/me/invitations": [],
    "/users/me/branches": [{ id: "scouts", name: "Scouts" }],
    "/users/me/group": group,
    "/users": [
      { ...profile, id: "educator", role: "EDUCATOR", branchId: "scouts" },
      { ...profile, id: "protagonist", role: "PROTAGONIST", branchId: "scouts" },
    ],
  };
  vi.spyOn(axiosClient, "get").mockImplementation(async (path) => ({ data: directory[path] }));
  render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user: { ...profile, role: "GROUP_LEADER", scoutGroupNumber: 42 }, refreshProfile }}>
        <ProfilePage labels={labels} />
      </AuthContext.Provider>
    </MemoryRouter>,
  );

  await screen.findByRole("heading", { name: labels.manageMembers });
  expect(Array.from(screen.getByLabelText(labels.branch).options, (option) => option.value)).toEqual(["", "scouts"]);
  expect(screen.getAllByRole("button", { name: labels.promote })).toHaveLength(1);
  expect(screen.getByRole("heading", { name: labels.branchesWithoutLeader })).toBeTruthy();
  expect(screen.queryByText(labels.designate)).toBeNull();
});
