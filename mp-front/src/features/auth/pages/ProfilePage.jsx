import { use, useActionState, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient, { apiErrorText, apiStatus } from "../../../core/api/axiosClient";
import AuthContext from "../../../core/context/AuthContext";
import { assignmentKey } from "../authSlice";
import { SubmitButton } from "../../../components/Button";
import GroupProfile, { GroupDetails, OfficialEmailForm } from "./GroupProfile";

const fieldClass = "mt-1 block min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 focus-visible:outline-2 focus-visible:outline-blue-600";
const panelClass = "space-y-4 rounded-xl border border-slate-200 bg-white p-4 md:p-6";
const headingClass = "text-xl font-semibold text-slate-900";
const emailOrId = (value) => value.includes("@") ? { email: value } : { userId: value };
const actionResult = async (work) => {
  try {
    await work();
    return { saved: true };
  } catch (error) {
    return { error: apiStatus(error), code: error.response?.data?.code };
  }
};

/**
 * Displays a role-management request result.
 * @param {object} props - Request state and localized status text.
 * @returns {import("react").ReactElement|null}
 */
const ActionResult = ({ result, labels }) => {
  if (result?.error !== undefined) {
    const message = labels.assignmentErrors?.[result.code] ?? apiErrorText(result.error, labels);
    return <p role="alert" className="text-red-700">{message}</p>;
  }
  return result?.saved ? <p role="status" className="text-green-800">{labels.saved}</p> : null;
};

/**
 * Displays the signed-in account's pending invitations and accepts one explicitly.
 * @param {object} props - Available invitations and the acceptance handler.
 * @returns {import("react").ReactElement}
 */
const Invitations = ({ invitations, onAccept, labels, currentGroupNumber }) => {
  const { acceptInvitation } = use(AuthContext);
  const [result, submit] = useActionState((_, fields) => actionResult(async () => {
    const id = fields.get("invitationId");
    if (await acceptInvitation(id)) onAccept(id);
  }), null);

  return (
    <section className={panelClass}>
      <h2 className={headingClass}>{labels.invitations}</h2>
      {invitations.length ? (
        <form action={submit} className="space-y-3">
          <ul className="divide-y divide-slate-200">
            {invitations.map((invitation) => (
              <li key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{labels.roles[invitation.role]}</p>
                  <p className="text-slate-600">{invitation.groupName} #{invitation.scoutGroupNumber} · {invitation.branchName}</p>
                  {currentGroupNumber && currentGroupNumber !== invitation.scoutGroupNumber && (
                    <p className="text-sm text-slate-700">{labels.transferInvitation}</p>
                  )}
                </div>
                <SubmitButton name="invitationId" value={invitation.id}>{labels.accept}</SubmitButton>
              </li>
            ))}
          </ul>
        </form>
      ) : <p className="text-slate-600">{labels.noInvitations}</p>}
      <ActionResult result={result} labels={labels} />
    </section>
  );
};

/**
 * Registers groups and designates group leaders for an administrator.
 * @param {object} props - Localized labels.
 * @returns {import("react").ReactElement}
 */
const AdminManagement = ({ labels, language }) => {
  const [directory, setDirectory] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([axiosClient.get("/admin/groups", options), axiosClient.get("/admin/districts", options)])
      .then(([groups, districts]) => setDirectory({ groups: groups.data, districts: districts.data }))
      .catch((failure) => {
        if (!controller.signal.aborted) setError(apiStatus(failure));
      });
    return () => controller.abort();
  }, []);

  const [registration, register] = useActionState((_, fields) => actionResult(async () => {
    const { data } = await axiosClient.post("/admin/groups", {
      scoutGroupNumber: Number(fields.get("groupNumber")),
      name: fields.get("groupName"),
      officialEmail: fields.get("officialEmail"),
      districtId: fields.get("districtId"),
      branches: fields.get("branchNames").split(/\r?\n/).map((name) => name.trim()).filter(Boolean),
    });
    setDirectory((current) => ({ ...current, groups: [...current.groups, data] }));
  }), null);

  const [designation, designate] = useActionState((_, fields) => actionResult(async () => {
    await axiosClient.post("/admin/group-leaders", {
      scoutGroupNumber: Number(fields.get("groupNumber")),
      ...emailOrId(fields.get("recipient").trim()),
    });
  }), null);

  const updateGroup = (updated) => {
    setDirectory((current) => ({
      ...current,
      groups: current.groups.map((group) => group.id === updated.id ? updated : group),
    }));
  };

  if (error !== null) return <p role="alert" className="text-red-700">{apiErrorText(error, labels)}</p>;
  if (!directory) return <p role="status">{labels.loading}</p>;

  return (
    <section className={panelClass}>
      <h2 className={headingClass}>{labels.manageGroups}</h2>
      <form action={register} className="grid gap-4 border-b border-slate-200 pb-5 sm:grid-cols-2">
        <label>{labels.groupNumber}<input className={fieldClass} name="groupNumber" type="number" min="1" required /></label>
        <label>{labels.groupName}<input className={fieldClass} name="groupName" maxLength="150" required /></label>
        <label>{labels.officialEmail}<input className={fieldClass} name="officialEmail" type="email" required /></label>
        <label>{labels.district}
          <select className={fieldClass} name="districtId" required defaultValue="">
            <option disabled value="">{labels.select}</option>
            {directory.districts.map((district) => (
              <option key={district.districtId} value={district.districtId}>
                {district.zoneName} · {labels.district} {district.districtNumber}
              </option>
            ))}
          </select>
        </label>
        <label>{labels.branchNames}<textarea className={fieldClass} name="branchNames" rows="3" required /></label>
        <div><SubmitButton disabled={!directory.districts.length}>{labels.registerGroup}</SubmitButton></div>
        <ActionResult result={registration} labels={labels} />
      </form>
      <ul className="space-y-2">
        {directory.groups.map((group) => (
          <li key={group.id}>
            <details className="rounded-md border border-slate-200 px-3">
              <summary className="min-h-11 cursor-pointer py-3 font-medium">
                #{group.scoutGroupNumber} · {group.name}
              </summary>
              <div className="pb-3">
                <GroupDetails group={group} labels={labels} language={language} />
                <OfficialEmailForm group={group} labels={labels} onSaved={updateGroup} />
              </div>
            </details>
          </li>
        ))}
      </ul>
      <div className="space-y-3">
        <h3 className="font-semibold">{labels.designate}</h3>
        {directory.groups.length ? (
          <form action={designate} className="grid gap-4 sm:grid-cols-2">
            <label>{labels.groupNumber}
              <select className={fieldClass} name="groupNumber" required defaultValue="">
                <option disabled value="">{labels.select}</option>
                {directory.groups.map((group) => <option key={group.id} value={group.scoutGroupNumber}>#{group.scoutGroupNumber} · {group.name}</option>)}
              </select>
            </label>
            <label>{labels.emailOrId}<input className={fieldClass} name="recipient" required /></label>
            <div><SubmitButton>{labels.designate}</SubmitButton></div>
            <ActionResult result={designation} labels={labels} />
          </form>
        ) : <p>{labels.noGroups}</p>}
      </div>
    </section>
  );
};

/**
 * Invites and promotes members within the signed-in group leader's group.
 * @param {object} props - Localized labels.
 * @returns {import("react").ReactElement}
 */
const GroupManagement = ({ labels }) => {
  const [directory, setDirectory] = useState(null);
  const [error, setError] = useState(null);
  const [recipient, setRecipient] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([axiosClient.get("/users/me/branches", options), axiosClient.get("/users", options)])
      .then(([branches, members]) => setDirectory({ branches: branches.data, members: members.data }))
      .catch((failure) => {
        if (!controller.signal.aborted) setError(apiStatus(failure));
      });
    return () => controller.abort();
  }, []);

  const [invitation, invite] = useActionState((_, fields) => actionResult(async () => {
    const memberId = fields.get("member");
    await axiosClient.post("/invitations", {
      branchId: fields.get("branchId"),
      role: fields.get("role"),
      ...(memberId ? { userId: memberId } : { email: fields.get("email").trim() }),
    });
    setRecipient("");
  }), null);

  const [promotion, promote] = useActionState((_, fields) => actionResult(async () => {
    const { data } = await axiosClient.post("/users/" + fields.get("userId") + "/branch-leader");
    setDirectory((current) => ({
      ...current,
      members: current.members.map((member) => member.id === data.id ? data : member),
    }));
  }), null);

  if (error !== null) return <p role="alert" className="text-red-700">{apiErrorText(error, labels)}</p>;
  if (!directory) return <p role="status">{labels.loading}</p>;

  const branchesWithoutLeader = directory.branches.filter((branch) =>
    !directory.members.some((member) => member.branchId === branch.id && member.role === "BRANCH_LEADER"));

  return (
    <section className={panelClass}>
      <h2 className={headingClass}>{labels.manageMembers}</h2>
      <form action={invite} className="grid gap-4 border-b border-slate-200 pb-5 sm:grid-cols-2">
        <label>{labels.member}
          <select className={fieldClass} name="member" value={recipient} onChange={(event) => setRecipient(event.target.value)}>
            <option value="">{labels.inviteByEmail}</option>
            {directory.members.map((member) => <option key={member.id} value={member.id}>{member.fullName} · {member.email}</option>)}
          </select>
        </label>
        {recipient === "" && <label>{labels.email}<input className={fieldClass} name="email" type="email" required /></label>}
        <label>{labels.role}
          <select className={fieldClass} name="role" required>
            <option value="EDUCATOR">{labels.roles.EDUCATOR}</option>
            <option value="PROTAGONIST">{labels.roles.PROTAGONIST}</option>
          </select>
        </label>
        <label>{labels.branch}
          <select className={fieldClass} name="branchId" required defaultValue="">
            <option disabled value="">{labels.select}</option>
            {directory.branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
          </select>
        </label>
        <div><SubmitButton disabled={!directory.branches.length}>{labels.sendInvitation}</SubmitButton></div>
        <ActionResult result={invitation} labels={labels} />
      </form>
      {branchesWithoutLeader.length > 0 && (
        <div>
          <h3 className="font-semibold">{labels.branchesWithoutLeader}</h3>
          <ul className="list-inside list-disc">
            {branchesWithoutLeader.map((branch) => <li key={branch.id}>{branch.name}</li>)}
          </ul>
        </div>
      )}
      <h3 className="font-semibold">{labels.currentMembers}</h3>
      {directory.members.length ? (
        <form action={promote}>
          <ul className="divide-y divide-slate-200">
            {directory.members.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0 wrap-anywhere">
                  <p className="font-medium">{member.fullName} · {member.email}</p>
                  <p className="text-slate-600">{labels.roles[member.role]} · {directory.branches.find((branch) => branch.id === member.branchId)?.name}</p>
                </div>
                {member.role === "EDUCATOR" && <SubmitButton name="userId" value={member.id}>{labels.promote}</SubmitButton>}
              </li>
            ))}
          </ul>
          <ActionResult result={promotion} labels={labels} />
        </form>
      ) : <p>{labels.noMembers}</p>}
    </section>
  );
};

/**
 * Renders the management panel permitted for the active role.
 * @param {object} props - Active role and localized labels.
 * @returns {import("react").ReactElement|null}
 */
const RoleManagement = ({ role, labels, language }) => {
  if (role === "ADMIN") return <AdminManagement labels={labels} language={language} />;
  if (role === "GROUP_LEADER") return <GroupManagement labels={labels} />;
  return null;
};

/**
 * Shows the Google profile and role controls for the current assignment.
 * @param {object} props - Localized profile and role-management labels.
 * @returns {import("react").ReactElement}
 */
const ProfilePage = ({ labels, language = "en" }) => {
  const { user, refreshProfile } = use(AuthContext);
  const [invitations, setInvitations] = useState(null);
  const [error, setError] = useState(null);
  const [branchName, setBranchName] = useState(null);
  const branchId = user.branchId;
  const scope = assignmentKey(user);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([refreshProfile(options.signal), axiosClient.get("/users/me/invitations", options)])
      .then(([, { data }]) => setInvitations(data))
      .catch((failure) => {
        if (!options.signal.aborted) setError(apiStatus(failure));
      });
    return () => controller.abort();
  }, [refreshProfile]);

  useEffect(() => {
    if (!branchId) return;
    const controller = new AbortController();
    axiosClient.get("/users/me/branches", { signal: controller.signal })
      .then(({ data }) => setBranchName({ id: branchId, name: data.find((branch) => branch.id === branchId)?.name }))
      .catch(() => {});
    return () => controller.abort();
  }, [branchId]);

  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-8 md:px-6">
      <h1 className="text-3xl font-bold text-slate-900">{labels.profile}</h1>
      <section className={panelClass}>
        <div className="flex flex-wrap items-center gap-4 wrap-anywhere">
          {user.avatar && <img src={user.avatar} alt="" referrerPolicy="no-referrer" className="size-14 rounded-full" />}
          <div className="min-w-0">
            <p className={headingClass}>{user.fullName}</p>
            <p className="text-slate-600">{user.email}</p>
          </div>
        </div>
        <dl className="grid gap-3 sm:grid-cols-3">
          <div><dt className="font-semibold">{labels.role}</dt><dd>{labels.roles[user.role] ?? labels.noRole}</dd></div>
          {branchId && <div><dt className="font-semibold">{labels.branch}</dt><dd>{branchName?.id === branchId ? branchName.name : branchId}</dd></div>}
        </dl>
        {!user.role && <p>{labels.noAssignment} <Link className="font-medium text-blue-700 underline" to="/schedule">{labels.sandbox}</Link>.</p>}
      </section>
      {user.scoutGroupNumber && <GroupProfile key={scope} canEditFoundingDate={user.role === "GROUP_LEADER"} labels={labels} language={language} />}
      {invitations && <Invitations invitations={invitations} currentGroupNumber={user.scoutGroupNumber} onAccept={(id) => setInvitations((items) => items.filter((item) => item.id !== id))} labels={labels} />}
      {error !== null && <p role="alert" className="text-red-700">{apiErrorText(error, labels)}</p>}
      {!invitations && error === null && <p role="status">{labels.loading}</p>}
      {invitations && <RoleManagement key={scope} role={user.role} labels={labels} language={language} />}
    </main>
  );
};

export default ProfilePage;
