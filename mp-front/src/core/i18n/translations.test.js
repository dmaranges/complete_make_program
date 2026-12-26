import assert from "node:assert/strict";
import test from "node:test";
import { translations } from "./translations.js";

const labelPaths = (labels) =>
  Object.entries(labels).flatMap(([key, value]) => {
    if (typeof value === "string") {
      assert.ok(value.trim(), `${key} must have a label`);
      return [key];
    }
    return labelPaths(value).map((path) => `${key}.${path}`);
  });

test("English and Spanish provide the same nonempty labels", () => {
  assert.deepEqual(labelPaths(translations.es).sort(), labelPaths(translations.en).sort());
  assert.deepEqual(Object.keys(translations.es.sandbox.fields), [
    "startTime",
    "title",
    "responsible",
    "objectives",
    "introduction",
    "description",
    "closure",
    "materials",
  ]);
});
