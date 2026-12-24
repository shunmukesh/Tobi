const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { Audit, redact } = require("../app/audit");

const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), "tobi-audit-"));
const lines = (file) =>
  fs
    .readFileSync(file, "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));

test("a request's record lists what was asked, done and how it ended", async () => {
  const dir = folder();
  const audit = new Audit(dir);
  audit.begin("Open Chrome");
  audit.note("actions", { steps: [{ action: "click", x: 10, y: 20 }] });
  audit.note("approval", { why: "allow", effect: "send" });
  audit.note("end", { kind: "done" });
  await audit.settled();
  const [name] = fs.readdirSync(dir);
  const events = lines(path.join(dir, name));
  assert.deepEqual(
    events.map((e) => e.event),
    ["request", "actions", "approval", "end"],
  );
  assert.equal(events[0].text, "Open Chrome");
  assert.deepEqual(events[1].steps, [{ action: "click", x: 10, y: 20 }]);
  assert.ok(events.every((e) => !Number.isNaN(Date.parse(e.at))));
});

test("nothing is recorded before a request begins", async () => {
  const dir = folder();
  const audit = new Audit(dir);
  audit.note("actions", { steps: [] });
  await audit.settled();
  assert.deepEqual(fs.readdirSync(dir), []);
});

test("secrets and pictures stay out of the record", () => {
  const out = redact({
    apiKey: "abc",
    header: "Authorization: Bearer abc.def-123",
    text: "use sk-abcdefghijklmnopqrstuv now",
    frame: "data:image/jpeg;base64,AAAA",
    steps: [{ action: "type", text: "hello" }],
    long: "x".repeat(3000),
  });
  assert.equal(out.apiKey, "[redacted]");
  assert.equal(out.header, "Authorization: [redacted]");
  assert.equal(out.text, "use [redacted] now");
  assert.equal(out.frame, "[picture]");
  assert.equal(out.steps[0].text, "hello");
  assert.equal(out.long.length, 2001);
});

test("a request may carry out only so many actions before asking again", () => {
  const audit = new Audit(folder(), { limit: 10 });
  audit.begin("Tidy up");
  assert.equal(audit.spend(8), true);
  assert.equal(audit.spend(2), true);
  assert.equal(audit.spend(1), false);
  audit.renew();
  assert.equal(audit.spend(8), true);
  audit.begin("Something else");
  assert.equal(audit.spend(10), true);
});

test("only the newest records are kept", async () => {
  const dir = folder();
  let tick = 0;
  const audit = new Audit(dir, {
    keep: 3,
    now: () => new Date(Date.UTC(2026, 0, 1, 0, 0, tick++)),
  });
  for (let i = 0; i < 6; i++) audit.begin("request " + i);
  await audit.settled();
  const kept = fs.readdirSync(dir).sort();
  assert.equal(kept.length, 3);
  assert.equal(lines(path.join(dir, kept.at(-1)))[0].text, "request 5");
});

test("a record that can't be written doesn't stop the request", async () => {
  const dir = folder();
  const blocked = path.join(dir, "file");
  fs.writeFileSync(blocked, "");
  const audit = new Audit(blocked);
  audit.begin("Open Chrome");
  audit.note("end", { kind: "done" });
  await audit.settled();
});
