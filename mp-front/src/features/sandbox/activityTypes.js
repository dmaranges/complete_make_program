export const defaultActivityType = "educational";

export const activityTypeRules = {
  educational: { hasEducationalDetails: true, hasParticipatingBranches: false },
  itinerary: { hasEducationalDetails: false, hasParticipatingBranches: false },
  group: { hasEducationalDetails: true, hasParticipatingBranches: true },
};

export const resolveActivityType = (type) =>
  Object.hasOwn(activityTypeRules, type) ? type : defaultActivityType;
