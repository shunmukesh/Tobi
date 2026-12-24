// Asking the AI again after a failure that passes on its own. The rule follows
// the retry policy of NVIDIA's NOCA agent (Apache-2.0); no code is taken from
// it. A request that may already have changed the computer is never repeated.
const { kind } = require("./trouble");

const statuses = new Set([408, 409, 425, 429, 500, 502, 503, 504, 529]);
const codes = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ENETUNREACH",
  "EHOSTUNREACH",
  "ENETDOWN",
  "EPIPE",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_SOCKET",
]);
// A way back that only the person can take: no second request helps.
const personal = new Set([
  "microphone",
  "access",
  "protected",
  "voiceModel",
  "signedOut",
  "key",
  "missing",
  "vision",
  "slowModel",
]);
// What a chat completions service says for HTTP 429. A plan that ran out
// reads differently and stays a limit.
const briefly = /rate limit reached\. Try again shortly\.$/;
const stopped = /^Paused\b|cancel|interrupted/i;
const status = /\b(?:returned|status:?|HTTP)\s+(\d{3})\b/i;
const lost =
  /timed out|could not (?:reach|resolve)|connection was refused|ended early|lost the connection|disconnected|stream (?:error|closed)|error sending request|fetch failed|connection (?:failed|reset|closed)|request failed\. Check your network/i;

// Whether a failure may pass on its own: a busy or failing server, a lost
// connection or a timeout. Takes an error or its message, with the HTTP status
// if there is one, and the connection in use as trouble.js names it.
function transient(error, code, connection) {
  const message =
    typeof error === "string" ? error : String(error?.message ?? "");
  if (stopped.test(message)) return false;
  const what = kind(message, connection);
  if (personal.has(what)) return false;
  if (what === "limit") return briefly.test(message);
  if (statuses.has(code)) return true;
  if (code === undefined && statuses.has(Number(status.exec(message)?.[1])))
    return true;
  if (code !== undefined) return false;
  if (error?.name === "TimeoutError" || codes.has(error?.cause?.code))
    return true;
  return lost.test(message);
}

const waits = [600, 1800];
const within = 10000;
// How long to wait before attempt number `attempt` (0 is the first retry),
// `elapsed` milliseconds after the request began. Undefined means give up.
function backoff(attempt, elapsed = 0, random = Math.random) {
  const base = waits[attempt];
  if (base === undefined) return undefined;
  const wait = Math.round(base * (1 + 0.2 * random()));
  return elapsed + wait > within ? undefined : wait;
}

// Each request to these opens with the whole question, so it can be sent
// again. A live session keeps its own connection and is left alone.
const repeatable = new Set([
  "chatgpt",
  "openai",
  "google",
  "openrouter",
  "trustedrouter",
  "vercel",
  "deepseek",
  "custom",
]);

class Retry {
  // `safe(token)` says that the request is still the current one and nothing
  // has been carried out for it. `send(input)` asks again with a new client.
  constructor({
    safe,
    send,
    note,
    waiting,
    now = Date.now,
    random,
    timer = setTimeout,
  }) {
    Object.assign(this, { safe, send, note, waiting, now, random, timer });
  }
  begin(input, connection, token) {
    this.clear();
    this.ask = { input, connection, token, attempt: 0, started: this.now() };
  }
  // The request got its answer or was given up.
  clear() {
    clearTimeout(this.pending);
    this.ask = undefined;
  }
  // True if the request is sent again, so the failure isn't shown.
  failed(message) {
    const { ask } = this;
    if (
      !ask ||
      !repeatable.has(ask.connection) ||
      !this.safe(ask.token) ||
      !transient(message, undefined, ask.connection)
    )
      return false;
    const wait = backoff(ask.attempt, this.now() - ask.started, this.random);
    // Given up: a later failure must not bring this request back.
    if (wait === undefined) return (this.clear(), false);
    ask.attempt++;
    this.note(ask.attempt, message);
    this.waiting();
    this.pending = this.timer(() => {
      // Stop during the wait ends it. Nothing is sent after that.
      if (this.ask === ask && this.safe(ask.token)) this.send(ask.input);
    }, wait);
    return true;
  }
}

module.exports = { transient, backoff, Retry };
