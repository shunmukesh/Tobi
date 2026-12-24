// A record of what each request did, kept on this computer: what was asked,
// every batch of actions with its arguments, each approval and how the request
// ended. The idea follows the audit events and work limits of NVIDIA's NOCA
// agent (Apache-2.0); no code is taken from it.
const fs = require("node:fs");
const path = require("node:path");

const hidden = "[redacted]";
const secretName = /key|token|secret|password|passwd|authorization|cookie/i;
const secretText = [
  /Bearer\s+[A-Za-z0-9._~+/-]+=*/gi,
  /\b(?:sk|pk|rk)-[A-Za-z0-9_-]{16,}/g,
  /\bgh[pousr]_[A-Za-z0-9]{20,}/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
];
// Pictures and long text would fill the disk without telling anyone more.
const longest = 2000;
function redact(value, name = "") {
  if (secretName.test(name) && value != null && typeof value !== "object")
    return hidden;
  if (typeof value === "string") {
    if (value.startsWith("data:")) return "[picture]";
    let text = value;
    for (const pattern of secretText) text = text.replace(pattern, hidden);
    return text.length > longest ? text.slice(0, longest) + "…" : text;
  }
  if (Array.isArray(value)) return value.map((item) => redact(item));
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, redact(item, key)]),
    );
  return value;
}

class Audit {
  // `limit` is how many actions one request may carry out before the person
  // is asked again. A request never counts as done because it ran out.
  constructor(folder, { keep = 50, limit = 60, now = () => new Date() } = {}) {
    Object.assign(this, { folder, keep, limit, now });
    this.file = null;
    this.spent = 0;
    this.count = 0;
    this.writing = Promise.resolve();
  }
  begin(text) {
    const stamp = this.now().toISOString().replace(/[:.]/g, "-");
    this.file = path.join(this.folder, `${stamp}-${++this.count}.jsonl`);
    this.spent = 0;
    this.writing = this.writing.then(() => this.prune()).catch(() => {});
    this.note("request", { text });
  }
  // The person asked to carry on: the same record, a fresh allowance.
  renew() {
    this.spent = 0;
  }
  spend(actions) {
    this.spent += actions;
    return this.spent <= this.limit;
  }
  note(event, data = {}) {
    const file = this.file;
    if (!file) return;
    let line;
    try {
      line = JSON.stringify({
        at: this.now().toISOString(),
        event,
        ...redact(data),
      });
    } catch {
      line = JSON.stringify({ at: this.now().toISOString(), event });
    }
    // A record that can't be written must never stop the request itself.
    this.writing = this.writing
      .then(() => fs.promises.mkdir(this.folder, { recursive: true }))
      .then(() => fs.promises.appendFile(file, line + "\n"))
      .catch(() => {});
  }
  async prune() {
    const names = (await fs.promises.readdir(this.folder).catch(() => []))
      .filter((name) => name.endsWith(".jsonl"))
      .sort();
    for (const name of names.slice(
      0,
      Math.max(0, names.length - this.keep + 1),
    ))
      await fs.promises.rm(path.join(this.folder, name), { force: true });
  }
  settled() {
    return this.writing;
  }
}

module.exports = { Audit, redact };
