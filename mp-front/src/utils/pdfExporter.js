import { scoutBranches, translations } from "../core/i18n/translations.js";
import { activityTypeRules, resolveActivityType } from "../features/sandbox/activityTypes.js";
import { isProgramImageLink, parseProgramLinkUrl } from "./programLinks.js";

const htmlEntities = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (character) => htmlEntities[character]);

const renderDetail = (label, value) =>
  value
    ? `<div class="detail-label">${label}</div><div class="detail-value">${escapeHtml(value)}</div>`
    : "";

const renderList = (label, items) => {
  if (!Array.isArray(items)) {
    return renderDetail(label, items);
  }
  if (items.length === 0) {
    return "";
  }
  return `
    <div class="detail-label">${label}</div>
    <ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
  `;
};

const renderEducationalDetails = (activity, { fields, print }) => `
    ${renderDetail(fields.objectives, activity.objectives)}
    ${renderDetail(fields.introduction, activity.introduction)}
    ${renderDetail(fields.description, activity.description)}
    ${renderDetail(print.location, activity.location)}
    ${renderDetail(print.development, activity.development)}
    ${renderDetail(fields.closure, activity.closure)}
    ${renderList(fields.materials, activity.materials)}
    ${renderDetail(print.resources, activity.resources)}
    ${renderDetail(print.summary, activity.summary)}
`;

const renderActivityDetail = (activity, labels, includeActivityType) => {
  const { fields, print, activityTypes } = labels;
  const type = resolveActivityType(activity.type);
  const { hasEducationalDetails, hasParticipatingBranches } = activityTypeRules[type];
  const branches = hasParticipatingBranches
    ? (activity.branches ?? []).map((branch) => scoutBranches[branch]).filter(Boolean)
    : [];

  return `
    <div class="activity-detail">
      <h3>${escapeHtml(activity.title || print.untitled)}</h3>
      ${includeActivityType ? renderDetail(fields.type, activityTypes[type]) : ""}
      ${renderDetail(fields.startTime, activity.startTime)}
      ${renderDetail(print.endTime, activity.endTime)}
      ${hasEducationalDetails ? renderEducationalDetails(activity, labels) : ""}
      ${renderList(fields.branches, branches)}
    </div>
  `;
};

const renderTimetable = (activities, labels) => {
  if (activities.length === 0) {
    return "";
  }
  const { fields, print } = labels;
  const hasEndTime = activities.some((activity) => activity.endTime);

  return `
    <h2>${print.schedule}</h2>
    <table>
      <thead>
        <tr>
          <th scope="col">${fields.startTime}</th>
          ${hasEndTime ? `<th scope="col">${print.endTime}</th>` : ""}
          <th scope="col">${fields.title}</th>
          <th scope="col">${fields.responsible}</th>
        </tr>
      </thead>
      <tbody>
        ${activities.map((activity) => `
          <tr>
            <td>${escapeHtml(activity.startTime || "-")}</td>
            ${hasEndTime ? `<td>${escapeHtml(activity.endTime || "-")}</td>` : ""}
            <td>${escapeHtml(activity.title || "-")}</td>
            <td>${escapeHtml(activity.responsible || "-")}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
};

const renderGoals = (dayGoals, label) =>
  dayGoals.length > 0
    ? `<h2>${label}</h2><ul>${dayGoals.map((goal) => `<li>${escapeHtml(goal)}</li>`).join("")}</ul>`
    : "";

const renderActivityDetails = (activities, labels, includeActivityType) =>
  activities.length > 0
    ? `<h2>${labels.print.details}</h2>${activities.map((activity) => renderActivityDetail(activity, labels, includeActivityType)).join("")}`
    : "";

const renderProgramLinks = (links, label) => {
  const items = links.map(({ url, type }) => {
    const target = parseProgramLinkUrl(url);
    if (!target) return "";
    const imageClass = isProgramImageLink(target, type) ? ' class="print-image-link"' : "";
    return `<li><a${imageClass} href="${escapeHtml(target.href)}" target="_blank" rel="noreferrer">${escapeHtml(url)}</a></li>`;
  }).join("");
  return items ? `<h2>${label}</h2><ul class="program-links">${items}</ul>` : "";
};

const appendPrintImage = async (link) => {
  const image = link.ownerDocument.createElement("img");
  image.alt = "";
  image.referrerPolicy = "no-referrer";
  image.src = link.href;

  let timer;
  const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve(false), 5000); });
  const decoded = await Promise.race([image.decode().then(() => true, () => false), timeout]);
  clearTimeout(timer);
  if (decoded) {
    link.after(image);
  } else {
    image.removeAttribute("src");
  }
};

const printDocument = (title, locale, content) => {
  const printWindow = window.open("", "", "width=800,height=600");

  if (!printWindow) {
    return;
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="${locale}">
      <head>
        <meta charset="UTF-8">
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; line-height: 1.6; color: #333; }
          h1 { color: #1e40af; border-bottom: 3px solid #1e40af; padding-bottom: 10px; }
          h2 { color: #1e40af; margin-top: 20px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          th { background-color: #1e40af; color: white; text-align: left; }
          th, td { padding: 10px; border-bottom: 1px solid #ddd; }
          tr:nth-child(even) { background-color: #f9fafb; }
          .activity-detail { margin-top: 20px; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
          .detail-label { font-weight: bold; color: #1e40af; margin-top: 10px; }
          .detail-value { margin-left: 10px; white-space: pre-wrap; overflow-wrap: anywhere; }
          .program-links li { break-inside: avoid; margin-block: 8px; overflow-wrap: anywhere; }
          .program-links img { display: block; width: auto; height: auto; max-width: min(100%, 80mm); max-height: 55mm; margin-top: 4px; }
        </style>
      </head>
      <body>
        ${content}
      </body>
    </html>
  `;

  printWindow.document.write(htmlContent);
  printWindow.document.close();
  const images = Array.from(printWindow.document.querySelectorAll(".print-image-link"));
  if (images.length === 0) {
    printWindow.print();
    return;
  }
  void Promise.all(images.map(appendPrintImage)).then(() => {
    if (!printWindow.closed) printWindow.print();
  });
};

const formatCalendarDay = (date, locale) =>
  date ? new Date(date).toLocaleDateString(locale, { timeZone: "UTC" }) : "";

export const exportPDFSchedule = (schedule, language = "en", { includeActivityType = true } = {}) => {
  const { date, emphasis, dayGoals = [], links = [], activities = [] } = schedule;
  const locale = language === "es" ? "es" : "en";
  const labels = translations[locale].sandbox;
  printDocument(labels.print.title, locale, `
    <h1>${labels.print.heading}</h1>
    <p>${labels.print.date} ${new Date().toLocaleDateString(locale)}</p>
    ${renderDetail(labels.activityDate, formatCalendarDay(date, locale))}
    ${renderDetail(labels.emphasis, emphasis)}
    ${renderTimetable(activities, labels)}
    ${renderGoals(dayGoals, labels.goals)}
    ${renderActivityDetails(activities, labels, includeActivityType)}
    ${renderProgramLinks(links, translations[locale].programLinks.heading)}
  `);
};

export const exportPDFProgramList = (programs, cycleName, language = "en") => {
  const locale = language === "es" ? "es" : "en";
  const labels = translations[locale].private;
  printDocument(labels.programs, locale, `
    <h1>${labels.programs}</h1>
    ${cycleName ? `<p>${escapeHtml(cycleName)}</p>` : ""}
    <table>
      <thead><tr><th scope="col">${labels.activityDate}</th><th scope="col">${labels.activityCount}</th></tr></thead>
      <tbody>
        ${programs.map((program) => `<tr>
          <td>${escapeHtml(formatCalendarDay(program.date, locale))}</td>
          <td>${escapeHtml(program.activityCount)}</td>
        </tr>`).join("")}
      </tbody>
    </table>
  `);
};
