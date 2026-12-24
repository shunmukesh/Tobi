// Careful mode: the model that did the work doesn't get the last word on
// “done”. Tobi looks at the screen once more, without acting, and ends with
// what it saw. The idea follows the assessor in NVIDIA's NOCA agent
// (Apache-2.0); no code is taken from it.
const checkPrompt =
  "Check the visible result of this request. Describe what you can verify without taking any action: ";
// Whether a request that just ended gets that second look. `local` means its
// words were a shortcut, a numbered choice, a workflow or a command, which
// never reach the AI. A request is checked once, and a check is never checked.
function doubleChecks({ careful, ai, kind, acted, request, local }) {
  return (
    careful === true &&
    ai === true &&
    kind === "done" &&
    acted === true &&
    !local &&
    !!request &&
    typeof request.text === "string" &&
    request.text.trim() !== "" &&
    !request.readOnly &&
    !request.inspect &&
    !request.answered
  );
}
module.exports = { checkPrompt, doubleChecks };
