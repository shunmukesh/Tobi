const test = require("node:test");
const assert = require("node:assert/strict");
const { checkPrompt, doubleChecks } = require("../app/careful");
const { setOption } = require("../app/options");
const { tables } = require("../app/i18n");

const ended = {
  careful: true,
  ai: true,
  kind: "done",
  acted: true,
  request: { text: "Archive the newest email" },
  local: false,
};

test("careful mode checks a finished AI request that acted", () => {
  assert.equal(doubleChecks(ended), true);
  assert.match(checkPrompt, /without taking any action/);
});

test("careful mode is off unless it was switched on", () => {
  for (const careful of [false, undefined, "yes", 1])
    assert.equal(doubleChecks({ ...ended, careful }), false);
});

test("only a request that ended as done after acting is checked", () => {
  for (const kind of ["reply", "paused", "notice", "note", "missed"])
    assert.equal(doubleChecks({ ...ended, kind }), false, kind);
  assert.equal(doubleChecks({ ...ended, acted: false }), false);
  assert.equal(doubleChecks({ ...ended, ai: false }), false);
  assert.equal(doubleChecks({ ...ended, local: true }), false);
});

test("a check is never checked and a request is checked once", () => {
  for (const mark of ["readOnly", "inspect", "answered"])
    assert.equal(
      doubleChecks({ ...ended, request: { ...ended.request, [mark]: true } }),
      false,
      mark,
    );
});

test("a conversation without words to repeat is not checked", () => {
  for (const request of [undefined, null, {}, { text: "  " }, { text: 3 }])
    assert.equal(doubleChecks({ ...ended, request }), false);
});

test("the careful setting is a switch and has its words in every language", () => {
  assert.equal(setOption({ a: 1 }, "careful", true).careful, true);
  assert.equal(setOption({ careful: true }, "careful", false).careful, false);
  assert.throws(() => setOption({}, "careful", "yes"));
  for (const [locale, table] of Object.entries(tables))
    for (const text of [
      "Double-check results",
      "Tobi looks at the screen once more before it says it’s done. Slower.",
    ])
      assert.ok(table[text], locale + ": " + text);
});
