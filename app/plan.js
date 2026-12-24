// A plan for a long request. The model gives it with its first actions, in the
// same call, and Tobi keeps it and repeats it with each later screen. The idea
// follows the planner of NVIDIA's NOCA agent (Apache-2.0); no code is taken
// from it. A short request never gets one, and none costs another model call.
const fewest = 2;
const most = 8;
const longest = 120;
const sequence =
  /\b(?:then|after that|afterwards|finally|lastly)\b|(?:^|[,.;:!?]\s*)(?:and\s+)?next\b/i;
const words = (text) => text.split(/\s+/).filter(Boolean).length;

// Only a request that clearly has several steps. When unsure, no plan.
function wantsPlan(text) {
  if (typeof text !== "string" || words(text) < 12) return false;
  if (sequence.test(text)) return true;
  const sentences = text.split(/[.!?]+\s+/).filter((part) => words(part) > 2);
  if (sentences.length > 1) return true;
  const clauses = text.split(/[,;]|\band\b/i).filter((part) => words(part) > 1);
  return clauses.length > 2;
}

const request = `\n\nThis request has several steps. In your first desktop call, also give plan: ${fewest} to ${most} short steps that cover the whole request.`;

// Whatever the model sent becomes a short list or nothing. It never fails.
function planSteps(value) {
  if (!Array.isArray(value)) return null;
  const steps = value
    .filter((step) => typeof step === "string")
    .map((step) =>
      step
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, longest)
        .replace(/[\s.;,]+$/, ""),
    )
    .filter(Boolean)
    .slice(0, most);
  return steps.length < fewest ? null : steps;
}

const reminder = (steps) =>
  "Plan: " +
  steps.map((step, i) => `${i + 1}) ${step}`).join("; ") +
  ". Continue with the first step the screen shows is not done; do not repeat finished steps.";

// One request's plan. The first valid one stays until the next request.
class Plan {
  constructor(text) {
    this.wanted = wantsPlan(text);
    this.steps = null;
  }
  ask() {
    return this.wanted && !this.steps ? request : "";
  }
  // Returns the steps only when they were kept just now.
  keep(value) {
    if (!this.wanted || this.steps) return null;
    return (this.steps = planSteps(value));
  }
  remind() {
    return this.steps ? reminder(this.steps) : "";
  }
}

// What a connection may do with the plan of the request in progress.
const planHooks = (current, note) => ({
  ask: () => current()?.ask() ?? "",
  keep(value) {
    const steps = current()?.keep(value);
    if (steps) note(steps);
  },
  remind: () => current()?.remind() ?? "",
});

module.exports = { wantsPlan, planSteps, reminder, Plan, planHooks, most };
