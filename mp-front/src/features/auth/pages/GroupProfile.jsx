import { useActionState, useEffect, useState } from "react";
import { SubmitButton } from "../../../components/Button";
import axiosClient, { apiErrorText, apiStatus } from "../../../core/api/axiosClient";

const inputClass = "mt-1 block min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 focus-visible:outline-2 focus-visible:outline-blue-600";
const formatDate = (date, language) =>
  new Intl.DateTimeFormat(language, { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));

/**
 * Displays the details of a scout group.
 * @param {object} props - Group details, localized labels and display language.
 * @returns {import("react").ReactElement}
 */
export const GroupDetails = ({ group, labels, language }) => {
  const fields = [
    [labels.groupName, group.name],
    [labels.groupNumber, group.scoutGroupNumber],
    [labels.district, group.districtNumber],
    [labels.zone, group.zoneName],
    [labels.officialEmail, group.officialEmail],
    [labels.foundingDate, group.foundingDate ? formatDate(group.foundingDate, language) : null],
  ];

  return (
    <dl className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0 wrap-anywhere">
          <dt className="font-semibold">{label}</dt>
          <dd>{value ?? labels.notProvided}</dd>
        </div>
      ))}
    </dl>
  );
};

/**
 * Lets the current group leader set or clear the group's foundation date.
 * @param {object} props - Saved date, localized labels and callback for updated group details.
 * @returns {import("react").ReactElement}
 */
const FoundingDateForm = ({ foundingDate, labels, onSaved }) => {
  const [date, setDate] = useState(foundingDate ?? "");
  const [result, submit, pending] = useActionState(async (_, fields) => {
    const value = fields.get("intent") === "clear" ? null : date;
    try {
      const { data } = await axiosClient.patch("/users/me/group/founding-date", { foundingDate: value });
      onSaved(data);
      setDate(data.foundingDate ?? "");
      return { saved: true };
    } catch (error) {
      return { error: apiStatus(error) };
    }
  }, null);

  return (
    <form action={submit} className="space-y-3 border-t border-slate-200 pt-4">
      <label className="block max-w-xs font-medium">
        {labels.editFoundingDate}
        <input
          type="date"
          value={date}
          disabled={pending}
          onChange={(event) => setDate(event.target.value)}
          className={inputClass}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <SubmitButton disabled={!date || date === foundingDate}>{labels.save}</SubmitButton>
        <SubmitButton name="intent" value="clear" variant="secondary" disabled={foundingDate === null}>
          {labels.clearFoundingDate}
        </SubmitButton>
      </div>
      {result?.error !== undefined && <p role="alert" className="text-red-700">{apiErrorText(result.error, labels)}</p>}
      {result?.saved && <p role="status" className="text-green-800">{labels.saved}</p>}
    </form>
  );
};

/**
 * Lets an administrator change the official email of a registered scout group.
 * @param {object} props - Selected group, localized labels and callback for the saved details.
 * @returns {import("react").ReactElement}
 */
export const OfficialEmailForm = ({ group, labels, onSaved }) => {
  const [email, setEmail] = useState(group.officialEmail);
  const [result, submit, pending] = useActionState(async () => {
    try {
      const { data } = await axiosClient.patch("/admin/groups/" + group.id + "/official-email", {
        officialEmail: email,
      });
      onSaved(data);
      setEmail(data.officialEmail);
      return { saved: true };
    } catch (error) {
      return { error: apiStatus(error) };
    }
  }, null);

  return (
    <form action={submit} className="mt-3 space-y-3 border-t border-slate-200 pt-3">
      <label className="block max-w-md font-medium">
        {labels.editOfficialEmail}
        <input type="email" required value={email} disabled={pending} className={inputClass}
          onChange={(event) => setEmail(event.target.value)} />
      </label>
      <SubmitButton disabled={email.trim().toLowerCase() === group.officialEmail}>{labels.save}</SubmitButton>
      {result?.error !== undefined && <p role="alert" className="text-red-700">{apiErrorText(result.error, labels)}</p>}
      {result?.saved && <p role="status" className="text-green-800">{labels.saved}</p>}
    </form>
  );
};

/**
 * Loads the group attached to the signed-in user's assignment.
 * @param {object} props - Edit permission, localized labels and display language.
 * @returns {import("react").ReactElement}
 */
const GroupProfile = ({ canEditFoundingDate, labels, language }) => {
  const [group, setGroup] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    axiosClient.get("/users/me/group", { signal: controller.signal })
      .then(({ data }) => setGroup(data))
      .catch((failure) => {
        if (!controller.signal.aborted) setError(apiStatus(failure));
      });
    return () => controller.abort();
  }, []);

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 md:p-6">
      <h2 className="text-xl font-semibold text-slate-900">{labels.groupDetails}</h2>
      {error !== null && <p role="alert" className="text-red-700">{apiErrorText(error, labels)}</p>}
      {!group && error === null && <p role="status">{labels.loading}</p>}
      {group && <GroupDetails group={group} labels={labels} language={language} />}
      {group && canEditFoundingDate && (
        <FoundingDateForm foundingDate={group.foundingDate} labels={labels} onSaved={setGroup} />
      )}
    </section>
  );
};

export default GroupProfile;
