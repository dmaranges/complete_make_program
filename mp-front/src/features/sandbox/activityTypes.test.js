import assert from "node:assert/strict";
import test from "node:test";
import { translations } from "../../core/i18n/translations.js";
import { activityTypeRules, resolveActivityType } from "./activityTypes.js";

test("the sandbox resolves an activity type or uses the educational default", () => {
  assert.equal(resolveActivityType(), "educational");
  assert.equal(resolveActivityType("unknown"), "educational");
  assert.equal(resolveActivityType("itinerary"), "itinerary");
  assert.equal(resolveActivityType("group"), "group");
});

test("educational details and participating branches follow the activity type", () => {
  assert.equal(activityTypeRules.educational.hasEducationalDetails, true);
  assert.equal(activityTypeRules.educational.hasParticipatingBranches, false);
  assert.equal(activityTypeRules.itinerary.hasEducationalDetails, false);
  assert.equal(activityTypeRules.itinerary.hasParticipatingBranches, false);
  assert.equal(activityTypeRules.group.hasEducationalDetails, true);
  assert.equal(activityTypeRules.group.hasParticipatingBranches, true);
});

test("the activity type catalog has a label in each supported language", () => {
  for (const labels of Object.values(translations)) {
    assert.deepEqual(
      Object.keys(labels.sandbox.activityTypes),
      Object.keys(activityTypeRules),
    );
  }
});
