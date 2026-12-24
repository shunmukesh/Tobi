const test = require("node:test");
const assert = require("node:assert/strict");
const {
  wantsPlan,
  planSteps,
  reminder,
  Plan,
  planHooks,
} = require("../app/plan");
const { tool, modelTool, validateModel } = require("../app/commands");
const { View, desktopTool } = require("../app/zoom");
const { Subscription } = require("../app/codex");
const { CustomGateway } = require("../app/vercel");

const long =
  "Open Chrome, search for the weather in Paris, then copy the first result into a new note.";
const steps = ["Open Chrome.", "Search the weather", " Copy it\ninto a note "];
const kept = ["Open Chrome", "Search the weather", "Copy it into a note"];
const line =
  "Plan: 1) Open Chrome; 2) Search the weather; 3) Copy it into a note. Continue with the first step the screen shows is not done; do not repeat finished steps.";
const scroll = [{ action: "scroll", effect: "none", dy: 90 }];

test("only a clearly multi-step request wants a plan", () => {
  for (const text of [
    "open chrome",
    "scroll down",
    "click the blue button and type hello",
    "What is on my screen?",
    "Click the next button, please.",
    "then press enter",
    "Please find the big green download button on this page for me now",
    "打开浏览器，然后搜索天气，最后把结果复制到新的笔记里。",
    "",
    null,
    42,
  ])
    assert.equal(wantsPlan(text), false, String(text));
  for (const text of [
    long,
    "Open the settings app and turn on dark mode. After that, close the window again.",
    "Go to the downloads folder and find the newest invoice. Rename it to match the date on it.",
    "Create a new folder on the desktop, move the three screenshots into it and rename the folder to Trip.",
    "Open the mail app and write a short reply to the last message from Sam, and finally archive the whole thread.",
    "Find the report in documents and open it in Word. Next, export it as a PDF to the desktop.",
  ])
    assert.equal(wantsPlan(text), true, text);
});

test("a plan from the model becomes a short list or nothing", () => {
  assert.deepEqual(planSteps(steps), kept);
  assert.deepEqual(planSteps(["a", 3, null, "", "  ", { b: 1 }, "b"]), [
    "a",
    "b",
  ]);
  const many = Array.from({ length: 30 }, (_, i) => "step " + i);
  assert.equal(planSteps(many).length, 8);
  assert.equal(planSteps(["x".repeat(900), "y"])[0].length, 120);
  for (const bad of [undefined, null, "open, then type", 7, {}, [], ["one"]])
    assert.equal(planSteps(bad), null);
  assert.equal(reminder(kept), line);
});

test("the first plan stays for the request and a short request never has one", () => {
  const plan = new Plan(long);
  assert.match(plan.ask(), /^\n\nThis request has several steps\./);
  assert.equal(plan.remind(), "");
  assert.equal(plan.keep("nonsense"), null);
  assert.match(plan.ask(), /plan: 2 to 8 short steps/);
  assert.deepEqual(plan.keep(steps), kept);
  assert.equal(plan.keep(["something", "else"]), null);
  assert.equal(plan.ask(), "");
  assert.equal(plan.remind(), line);
  const short = new Plan("open chrome");
  assert.equal(short.ask(), "");
  assert.equal(short.keep(steps), null);
  assert.equal(short.remind(), "");
});

test("a connection reaches only the plan of the request in progress", () => {
  let current = null;
  const notes = [];
  const hooks = planHooks(
    () => current,
    (kept) => notes.push(kept),
  );
  assert.equal(hooks.ask(), "");
  assert.equal(hooks.remind(), "");
  hooks.keep(steps);
  assert.deepEqual(notes, []);
  current = new Plan(long);
  assert.notEqual(hooks.ask(), "");
  hooks.keep(steps);
  hooks.keep(steps);
  assert.deepEqual(notes, [kept]);
  assert.equal(hooks.remind(), line);
  // A new request, or none, has no plan to repeat.
  current = new Plan("scroll down");
  assert.equal(hooks.remind(), "");
  current = null;
  assert.equal(hooks.remind(), "");
});

test("every desktop tool offers an optional plan", () => {
  const { plan } = tool.parameters.properties;
  assert.deepEqual(
    { type: plan.type, maxItems: plan.maxItems, items: plan.items },
    { type: "array", maxItems: 8, items: { type: "string" } },
  );
  assert.deepEqual(tool.parameters.required, ["steps"]);
  const refs = { controlRefs: true, observe() {}, bind() {} };
  for (const made of [
    modelTool(refs),
    modelTool({}, " Zoom."),
    desktopTool({ zoom() {} }),
  ]) {
    assert.equal(made.parameters.properties.plan, plan);
    assert.deepEqual(made.parameters.required, ["steps"]);
  }
  // The steps are checked exactly as before.
  assert.deepEqual(validateModel(structuredClone(scroll)), scroll);
});

test("a view keeps any plan aside and never fails a batch because of it", async () => {
  const seen = [];
  let line = "";
  const client = {
    frame: async () => "frame",
    act: async () => "Done",
    observe: async () => "controls",
    plan: { keep: (value) => seen.push(value), remind: () => line },
  };
  const view = new View(client);
  assert.equal((await view.read(() => true)).hint, "controls");
  for (const plan of [undefined, "text", 5, {}, ["x".repeat(5000)], steps])
    assert.deepEqual(view.resolve(structuredClone(scroll), plan), {
      steps: scroll,
    });
  assert.equal(seen.length, 6);
  assert.throws(() => view.resolve([], steps), /Expected 1–8 actions/);
  line = "Plan: 1) a; 2) b.";
  assert.equal(
    (await view.read(() => true)).hint,
    "controls\nPlan: 1) a; 2) b.",
  );
  client.observe = undefined;
  assert.equal((await view.read(() => true)).hint, "Plan: 1) a; 2) b.");
  // A connection without the hooks gets exactly what it got before.
  const plain = new View({ frame: async () => "frame", act: async () => "" });
  assert.deepEqual(await plain.read(() => true), {
    image: "frame",
    prompt: "",
    hint: undefined,
  });
  assert.deepEqual(plain.resolve(structuredClone(scroll), steps), {
    steps: scroll,
  });
});

// What main.js gives each connection, with one request in progress.
function hooks(text, notes = []) {
  const plan = new Plan(text);
  return planHooks(
    () => plan,
    (kept) => notes.push(kept),
  );
}

class Mock {
  messages = [];
  account() {
    return true;
  }
  async request(method, p) {
    this.messages.push({ method, p });
    if (method === "model/list")
      return { data: [{ model: "mock", inputModalities: ["image"] }] };
    if (method === "thread/start") return { thread: { id: "test" } };
    if (method === "turn/start") return { turn: { id: "turn" } };
  }
  send(msg) {
    this.messages.push(msg);
  }
  close() {}
}
function codex(text, notes) {
  let frames = 0;
  return new Subscription(
    null,
    {
      arm() {},
      cancel() {},
      status() {},
      preferences: "",
      frame: async () => "frame " + ++frames,
      act: async () => "Sent",
      done() {},
      error: assert.fail,
      plan: hooks(text, notes),
    },
    Mock,
  );
}
const call = (id, args) => ({
  id,
  method: "item/tool/call",
  params: {
    threadId: "test",
    turnId: "turn",
    tool: "desktop",
    arguments: args,
  },
});
const asked = (bot) =>
  bot.server.messages.find((m) => m.method === "turn/start").p.input.at(-1)
    .text;
const result = (bot) => bot.server.messages.at(-1).result.contentItems[0].text;

test("ChatGPT gives its plan with the first actions and gets it back with each screen", async () => {
  const notes = [];
  const bot = codex(long, notes);
  await bot.ask(long);
  assert.equal(
    asked(bot),
    long +
      "\n\nThis request has several steps. In your first desktop call, also give plan: 2 to 8 short steps that cover the whole request.",
  );
  assert.equal(
    bot.server.messages.filter((m) => m.method === "turn/start").length,
    1,
  );
  await bot.receive(call(1, { plan: steps, steps: structuredClone(scroll) }));
  assert.deepEqual(notes, [kept]);
  assert.equal(result(bot), "Sent\n" + line);
  // A later, different plan changes nothing.
  await bot.receive(
    call(2, { plan: ["Other", "Things"], steps: structuredClone(scroll) }),
  );
  assert.deepEqual(notes, [kept]);
  assert.equal(result(bot), "Sent\n" + line);
  assert.equal(
    bot.server.messages.filter((m) => m.method === "turn/start").length,
    1,
  );
});

test("ChatGPT neither gets asked for a plan nor hears one back on a short request", async () => {
  const notes = [];
  const bot = codex("scroll the page a bit", notes);
  await bot.ask("scroll the page a bit");
  assert.equal(asked(bot), "scroll the page a bit");
  await bot.receive(call(1, { plan: steps, steps: structuredClone(scroll) }));
  assert.equal(result(bot), "Sent");
  await bot.receive(call(2, { plan: 7, steps: structuredClone(scroll) }));
  assert.equal(result(bot), "Sent");
  assert.deepEqual(notes, []);
  // A connection without the hooks sends the words alone.
  const bare = codex(long);
  delete bare.plan;
  await bare.ask(long);
  assert.equal(asked(bare), long);
  await bare.receive(call(1, { plan: steps, steps: structuredClone(scroll) }));
  assert.equal(result(bare), "Sent");
});

function gateway(text, notes, replies) {
  const sent = [];
  const answers = [];
  let frames = 0;
  const client = new CustomGateway(
    "sample",
    {
      baseUrl: "http://127.0.0.1:8081/v1",
      model: "vision/model",
      preferences: "",
      arm() {},
      cancel() {},
      status() {},
      frame: async () => "data:image/jpeg;base64,AA" + "A".repeat(4 * ++frames),
      act: async () => "Sent",
      done: (answer) => answers.push(answer),
      error: assert.fail,
      plan: hooks(text, notes),
    },
    async (_, { body }) => {
      sent.push(JSON.parse(body));
      const args = replies[sent.length - 1];
      const message = args
        ? {
            role: "assistant",
            tool_calls: [
              {
                id: "call " + sent.length,
                type: "function",
                function: { name: "desktop", arguments: JSON.stringify(args) },
              },
            ],
          }
        : { role: "assistant", content: "All done" };
      return Response.json({ choices: [{ message }] });
    },
  );
  return { client, sent, answers };
}
const texts = (body) =>
  body.messages
    .at(-1)
    .content.filter((part) => part.type === "text")
    .map((part) => part.text);

test("a gateway model gives its plan with the first actions and gets it back with each screen", async () => {
  const notes = [];
  const { client, sent, answers } = gateway(long, notes, [
    { plan: steps, steps: scroll },
    { steps: scroll },
  ]);
  await client.ask(long);
  assert.deepEqual(answers, ["All done"]);
  assert.equal(sent.length, 3);
  assert.deepEqual(texts(sent[0]), [
    long +
      "\n\nThis request has several steps. In your first desktop call, also give plan: 2 to 8 short steps that cover the whole request.",
  ]);
  assert.ok(sent[0].tools[0].function.parameters.properties.plan);
  assert.deepEqual(notes, [kept]);
  for (const body of sent.slice(1))
    assert.deepEqual(texts(body), ["Updated screen after your actions.", line]);
  // Only the newest screen carries the reminder.
  assert.equal(JSON.stringify(sent[2].messages).split("Plan: 1)").length, 2);
  assert.deepEqual(client.history[0], { role: "user", content: long });
});

test("a gateway model is neither asked for a plan nor hears one back on a short request", async () => {
  const notes = [];
  const { client, sent, answers } = gateway("scroll the page a bit", notes, [
    { plan: steps, steps: scroll },
    { plan: "wrong", steps: scroll },
  ]);
  await client.ask("scroll the page a bit");
  assert.deepEqual(answers, ["All done"]);
  assert.deepEqual(texts(sent[0]), ["scroll the page a bit"]);
  for (const body of sent.slice(1))
    assert.deepEqual(texts(body), ["Updated screen after your actions."]);
  assert.deepEqual(notes, []);
  assert.doesNotMatch(JSON.stringify(sent.map((s) => s.messages)), /Plan: 1\)/);
});
