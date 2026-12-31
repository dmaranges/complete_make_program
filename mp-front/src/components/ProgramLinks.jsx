import { useId } from "react";
import Button from "./Button";
import { translations } from "../core/i18n/translations.js";
import { maxProgramLinkLength, maxProgramLinks, parseProgramLinkUrl } from "../utils/programLinks.js";

const inputClass = "block min-h-11 w-full min-w-0 rounded-md border border-slate-300 px-3 py-2 focus-visible:outline-2 focus-visible:outline-blue-600";
const headingClass = "text-xl font-semibold text-slate-900";

/**
 * Edits a program's links or displays them as read-only references.
 * @param {object} props - Links, edit permission, change callback, and active language.
 * @returns {import("react").ReactElement}
 */
const ProgramLinks = ({ links, editable, onChange, language }) => {
  const errorId = useId();
  const labels = translations[language].programLinks;
  const changeLink = (index, patch) =>
    onChange(links.map((link, position) => position === index ? { ...link, ...patch } : link));

  if (!editable) {
    return (
      <div className="space-y-3">
        <h2 className={headingClass}>{labels.heading}</h2>
        {links.length === 0 ? <p className="text-slate-600">{labels.empty}</p> : (
          <ul className="space-y-2">
            {links.map(({ url }, index) => {
              const target = parseProgramLinkUrl(url);
              return target && (
                <li key={index}>
                  <a className="wrap-anywhere text-blue-700 underline" href={target.href} target="_blank" rel="noreferrer">{url}</a>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h2 className={headingClass}>{labels.heading}</h2>
      {links.map((link, index) => {
        const target = parseProgramLinkUrl(link.url);
        const invalid = Boolean(link.url.trim()) && !target;
        const fieldErrorId = errorId + "-" + index;
        return (
          <div key={index} className="space-y-1">
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
              <input
                className={inputClass}
                type="text"
                inputMode="url"
                maxLength={maxProgramLinkLength}
                aria-label={labels.address + " " + (index + 1)}
                aria-invalid={invalid || undefined}
                aria-describedby={invalid ? fieldErrorId : undefined}
                placeholder="https://"
                value={link.url}
                onChange={(event) => changeLink(index, { url: event.target.value })}
              />
              <select
                className={inputClass}
                aria-label={labels.type + " " + (index + 1)}
                value={link.type}
                onChange={(event) => changeLink(index, { type: event.target.value })}
              >
                <option value="auto">{labels.auto}</option>
                <option value="image">{labels.image}</option>
              </select>
              <Button variant="secondary" aria-label={labels.remove + " " + (index + 1)} onClick={() => onChange(links.filter((_, position) => position !== index))}>
                {labels.remove}
              </Button>
            </div>
            {invalid && <p id={fieldErrorId} className="text-sm text-red-700">{labels.invalid}</p>}
            {target && (
              <a className="inline-flex min-h-11 items-center text-sm text-blue-700 underline" href={target.href} target="_blank" rel="noreferrer">
                {labels.open}<span className="sr-only"> {index + 1}</span>
              </a>
            )}
          </div>
        );
      })}
      <Button variant="secondary" disabled={links.length >= maxProgramLinks} onClick={() => onChange([...links, { url: "", type: "auto" }])}>
        {labels.add}
      </Button>
    </div>
  );
};

export default ProgramLinks;
