const test = require("node:test");
const assert = require("node:assert/strict");
const { setImmediate: tick } = require("node:timers/promises");
const { transient, backoff, Retry } = require("../app/retry");
const { kind } = require("../app/trouble");
const { CustomGateway } = require("../app/vercel");
const { Subscription } = require("../app/codex");

test("a busy or failing service and a lost connection may pass on their own", () => {
  for (const status of [408, 409, 425, 429, 500, 502, 503, 504, 529])
    assert.equal(transient("", status), true, String(status));
  for (const message of [
    "OpenAI returned 503.",
    "Custom gateway returned 529.",
    "OpenAI rate limit reached. Try again shortly.",
    "{provider} timed out. Try again.",
    "Could not reach {provider}. Check your network or proxy settings.",
    "Could not resolve {provider}. Check your network and DNS.",
    "The {provider} connection was refused. Check your network or proxy settings.",
    "The response from {provider} ended early. Check your connection.",
    "{provider} request failed. Check your network and API key.",
  ])
    assert.equal(transient(message, undefined, "openai"), true, message);
  for (const message of [
    "Lost the connection to Codex.",
    "Codex timed out during turn/start",
    "stream disconnected before completion",
    "exceeded retry limit, last status: 429 Too Many Requests",
    "unexpected status 503 Service Unavailable",
  ])
    assert.equal(transient(message, undefined, "chatgpt"), true, message);
  const reset = Object.assign(TypeError("fetch failed"), {
    cause: { code: "ECONNRESET" },
  });
  assert.equal(transient(reset), true);
  assert.equal(transient(new DOMException("late", "TimeoutError")), true);
});

test("what only the person can put right is never asked again", () => {
  for (const [message, connection] of [
    ["Sign in with ChatGPT in Tobi Settings.", "chatgpt"],
    ["Codex stopped. Update the Codex CLI and retry.", "chatgpt"],
    ["Could not launch Codex. Check the CLI installation.", "chatgpt"],
    ["You've hit your usage limit. Try again later.", "chatgpt"],
    ["unexpected status 429: You exceeded your current quota", "chatgpt"],
    ["ChatGPT request interrupted.", "chatgpt"],
    ["ChatGPT ended the turn during an action.", "chatgpt"],
    ["Check your OpenAI API key.", "openai"],
    ["OpenAI needs more credits.", "openai"],
    ["OpenAI returned 400. Check model availability.", "openai"],
    ["OpenAI returned 404. Check model availability.", "openai"],
    ["Unsupported tool request.", "openai"],
    ["Invalid tool arguments from OpenAI.", "openai"],
    ["No answer from this model.", "openai"],
    ["Voice stopped. Check your microphone and try again.", "openai"],
    ["Paused · Duplicate tool request.", "openai"],
    ["Paused · You took control", "openai"],
    ["Paused after 20 steps.", "openai"],
    ["Paused. Ask to continue.", "chatgpt"],
    ["Cancelled", "openai"],
    ["Action cancelled", "openai"],
    ["Windows blocked input", "openai"],
    ["", "openai"],
  ])
    assert.equal(transient(message, undefined, connection), false, message);
  for (const status of [400, 401, 402, 403, 404, 422, 200, 501])
    assert.equal(transient("", status), false, String(status));
  // The status doesn't outweigh what the message says.
  assert.equal(transient("Check your OpenAI API key.", 503, "openai"), false);
  assert.equal(transient("Paused · You took control", 503), false);
  // A plan that ran out stays a limit. A short-lived one is worth a wait.
  assert.equal(kind("OpenAI rate limit reached. Try again shortly."), "limit");
  assert.equal(transient("OpenAI needs more credits.", 429, "openai"), false);
});

test("two retries, about 0.6 and 1.8 seconds apart, within ten seconds", () => {
  assert.equal(
    backoff(0, 0, () => 0),
    600,
  );
  assert.equal(
    backoff(1, 0, () => 0),
    1800,
  );
  assert.equal(
    backoff(0, 0, () => 1),
    720,
  );
  assert.equal(
    backoff(1, 0, () => 1),
    2160,
  );
  assert.equal(
    backoff(2, 0, () => 0),
    undefined,
  );
  assert.equal(
    backoff(0, 9400, () => 0),
    600,
  );
  assert.equal(
    backoff(0, 9401, () => 0),
    undefined,
  );
  assert.equal(
    backoff(1, 8300, () => 0),
    undefined,
  );
  for (let i = 0; i < 50; i++) {
    const wait = backoff(0);
    assert.ok(wait >= 600 && wait <= 720);
  }
});

// The part of main.js that owns the request: whether anything was carried
// out, whether it was stopped, and the client in use.
function desk(make, connection) {
  const state = {
    acted: false,
    epoch: 1,
    notes: [],
    waits: [],
    shown: 0,
    errors: [],
    answers: [],
    clients: [],
  };
  const ended = Promise.withResolvers();
  const retry = new Retry({
    safe: (token) => token === state.epoch && !state.acted,
    note: (attempt, error) => state.notes.push({ attempt, error }),
    waiting: () => state.shown++,
    send: (input) => ask(input),
    now: () => 0,
    random: () => 0,
    timer: (run, ms) => {
      state.waits.push(ms);
      return setTimeout(run, 0);
    },
  });
  const callbacks = {
    preferences: "",
    arm() {},
    cancel() {},
    status() {},
    frame: async () => "data:image/jpeg;base64,AA==",
    act: async () => {
      state.acted = true;
    },
    done: (text) => {
      retry.clear();
      state.answers.push(text);
      ended.resolve();
    },
    error: (message) => {
      if (retry.failed(message)) return;
      state.errors.push(message);
      ended.resolve();
    },
  };
  function ask(input) {
    const client = make(callbacks);
    state.clients.push(client);
    return client.ask(input);
  }
  return {
    state,
    retry,
    ended: ended.promise,
    start(input) {
      retry.begin(input, connection, state.epoch);
      return ask(input);
    },
  };
}
const gateway = (request) => (callbacks) =>
  new CustomGateway(
    "sample",
    { ...callbacks, baseUrl: "http://127.0.0.1:8081/v1", model: "vision" },
    request,
  );
const toolCall = () =>
  Response.json({
    choices: [
      {
        message: {
          role: "assistant",
          tool_calls: [
            {
              id: "call-1",
              type: "function",
              function: {
                name: "desktop",
                arguments: JSON.stringify({
                  steps: [
                    {
                      action: "label",
                      effect: "none",
                      x: 123,
                      y: 456,
                      text: "Hi",
                    },
                  ],
                }),
              },
            },
          ],
        },
      },
    ],
  });

test("a service that fails before anything ran is asked again and answers", async () => {
  let calls = 0;
  const { state, ended, start } = desk(
    gateway(async () =>
      ++calls < 3
        ? new Response("busy", { status: 503 })
        : Response.json({ choices: [{ message: { content: "A chart." } }] }),
    ),
    "custom",
  );
  await start("What is on screen?");
  await ended;
  assert.equal(calls, 3);
  assert.equal(state.clients.length, 3);
  assert.deepEqual(state.answers, ["A chart."]);
  assert.deepEqual(state.errors, []);
  assert.deepEqual(state.notes, [
    { attempt: 1, error: "Custom gateway returned 503." },
    { attempt: 2, error: "Custom gateway returned 503." },
  ]);
  assert.deepEqual(state.waits, [600, 1800]);
  assert.equal(state.shown, 2);
});

test("a failure after an action is shown and never asked again", async () => {
  let calls = 0;
  const { state, ended, start } = desk(
    gateway(async () =>
      ++calls === 1 ? toolCall() : new Response("busy", { status: 503 }),
    ),
    "custom",
  );
  await start("Mark the button");
  await ended;
  assert.equal(state.acted, true);
  assert.equal(calls, 2);
  assert.equal(state.clients.length, 1);
  assert.deepEqual(state.errors, ["Custom gateway returned 503."]);
  assert.deepEqual(state.notes, []);
});

test("a third failure, a key problem and a live session are shown as they are", async () => {
  let calls = 0;
  const busy = desk(
    gateway(async () => (calls++, new Response("busy", { status: 502 }))),
    "custom",
  );
  await busy.start("What is on screen?");
  await busy.ended;
  assert.equal(calls, 3);
  assert.deepEqual(busy.state.errors, ["Custom gateway returned 502."]);
  assert.equal(busy.state.notes.length, 2);

  calls = 0;
  const key = desk(
    gateway(async () => (calls++, new Response("no", { status: 401 }))),
    "custom",
  );
  await key.start("What is on screen?");
  await key.ended;
  assert.equal(calls, 1);
  assert.deepEqual(key.state.errors, ["Check your Custom gateway API key."]);

  const live = desk(() => assert.fail(), "gemini");
  live.retry.begin("Hello", "gemini", 1);
  assert.equal(live.retry.failed("Gemini returned 503."), false);
});

test("Stop during the wait ends the request, and an answer ends the retries", async () => {
  let calls = 0;
  const waiting = [];
  const stopped = desk(
    gateway(async () => (calls++, new Response("busy", { status: 503 }))),
    "custom",
  );
  stopped.retry.timer = (run) => waiting.push(run);
  await stopped.start("What is on screen?");
  assert.equal(waiting.length, 1);
  stopped.state.epoch++;
  waiting[0]();
  await tick();
  assert.equal(calls, 1);
  assert.equal(stopped.state.clients.length, 1);
  // Too late to matter: the request it belonged to is over.
  assert.equal(stopped.retry.failed("Custom gateway returned 503."), false);

  const answered = desk(() => assert.fail(), "custom");
  answered.retry.begin("Hello", "custom", 1);
  answered.retry.clear();
  assert.equal(answered.retry.failed("Custom gateway returned 503."), false);

  // Ten seconds after the first try, the failure is shown.
  let now = 0;
  const late = desk(() => assert.fail(), "custom");
  late.retry.now = () => now;
  late.retry.begin("Hello", "custom", 1);
  now = 9500;
  assert.equal(late.retry.failed("Custom gateway returned 503."), false);
});

class Mock {
  messages = [];
  account() {
    return true;
  }
  async request(method, p) {
    this.messages.push({ method, p });
    if (method === "model/list")
      return { data: [{ model: "mock", inputModalities: ["audio", "image"] }] };
    if (method === "thread/start") return { thread: { id: "test" } };
    if (method === "turn/start") return { turn: { id: "turn" } };
  }
  send(msg) {
    this.messages.push(msg);
  }
  close() {}
}
const turn = (status, message) => ({
  method: "turn/completed",
  params: {
    threadId: "test",
    turn: { id: "turn", status, ...(message && { error: { message } }) },
  },
});
const reply = {
  method: "item/completed",
  params: {
    threadId: "test",
    turnId: "turn",
    item: { type: "agentMessage", text: "A chart." },
  },
};
const tool = {
  id: 1,
  method: "item/tool/call",
  params: {
    threadId: "test",
    turnId: "turn",
    tool: "desktop",
    arguments: {
      steps: [{ action: "label", effect: "none", x: 123, y: 456, text: "Hi" }],
    },
  },
};
const chatgpt = (callbacks) => new Subscription(null, callbacks, Mock);

test("ChatGPT is asked again when a turn fails before anything ran", async () => {
  const { state, ended, start } = desk(chatgpt, "chatgpt");
  await start("What is on screen?");
  state.clients[0].server.onEvent(
    turn("failed", "unexpected status 503 Service Unavailable"),
  );
  while (state.clients.length < 2) await tick();
  const [first, second] = state.clients;
  assert.equal(first.closed, true);
  while (!second.current) await tick();
  second.server.onEvent(reply);
  second.server.onEvent(turn("completed"));
  await ended;
  assert.deepEqual(state.answers, ["A chart."]);
  assert.deepEqual(state.errors, []);
  assert.deepEqual(state.notes, [
    { attempt: 1, error: "unexpected status 503 Service Unavailable" },
  ]);
});

test("ChatGPT shows a failed turn after an action, and a used-up plan at once", async () => {
  const acted = desk(chatgpt, "chatgpt");
  await acted.start("Mark the button");
  const { server } = acted.state.clients[0];
  server.onEvent(tool);
  while (!server.messages.some((m) => m.result)) await tick();
  server.onEvent(turn("failed", "unexpected status 503 Service Unavailable"));
  await acted.ended;
  assert.equal(acted.state.clients.length, 1);
  assert.deepEqual(acted.state.errors, [
    "unexpected status 503 Service Unavailable",
  ]);
  assert.deepEqual(acted.state.notes, []);

  const limit = desk(chatgpt, "chatgpt");
  await limit.start("What is on screen?");
  limit.state.clients[0].server.onEvent(
    turn("failed", "You've hit your usage limit. Try again later."),
  );
  await limit.ended;
  assert.equal(limit.state.clients.length, 1);
  assert.deepEqual(limit.state.notes, []);
});
