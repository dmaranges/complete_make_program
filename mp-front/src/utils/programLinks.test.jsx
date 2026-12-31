import { afterEach, expect, test, vi } from "vitest";
import { exportPDFSchedule } from "./pdfExporter.js";
import { isInvalidProgramLink, programLinksForSave } from "./programLinks.js";

afterEach(() => vi.restoreAllMocks());

test("rejects non-HTTP links and credentials and omits blank rows", () => {
  expect(isInvalidProgramLink({ url: "javascript:alert(1)" })).toBe(true);
  expect(isInvalidProgramLink({ url: "https://user:password@example.com/image.png" })).toBe(true);
  expect(programLinksForSave([
    { url: " ", type: "auto" },
    { url: " https://example.com/video ", type: "auto" },
  ])).toEqual([{ url: "https://example.com/video", type: "auto" }]);
});

test("prints loaded images and keeps links for videos and unavailable images", async () => {
  const printable = document.implementation.createHTMLDocument();
  let finishPrint;
  const printed = new Promise((resolve) => { finishPrint = resolve; });
  vi.spyOn(window, "open").mockReturnValue({ document: printable, closed: false, print: finishPrint });
  const decode = vi.fn(function () {
    return this.src.includes("missing") ? Promise.reject(new Error("Image unavailable")) : Promise.resolve();
  });
  const createElement = printable.createElement.bind(printable);
  vi.spyOn(printable, "createElement").mockImplementation((tag) => {
    const element = createElement(tag);
    if (tag === "img") element.decode = decode;
    return element;
  });

  exportPDFSchedule({ links: [
    { url: "https://example.com/photo.PNG?size=large", type: "auto" },
    { url: "https://example.com/missing", type: "image" },
    { url: "https://example.com/video", type: "auto" },
  ] });
  await printed;

  expect(printable.querySelectorAll(".program-links a")).toHaveLength(3);
  expect(decode).toHaveBeenCalledTimes(2);
  expect(printable.querySelectorAll(".program-links img")).toHaveLength(1);
  expect(printable.querySelector(".program-links img").src).toContain("photo.PNG");
  expect(printable.querySelector("style").textContent).toContain("max-height: 55mm");
});
