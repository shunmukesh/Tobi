<p align="center">
  <img src="assets/icon.png" width="128" alt="Tobi logo: a white top hat with a pink and orange band on a blue and violet glass tile">
</p>

<h1 align="center">Tobi: the open-source alternative to OpenAI Skydive</h1>

<p align="center">
  <b>Tell your computer what to do. Tobi looks at the screen and does it.</b><br>
  A free AI desktop agent you control by voice or text. It clicks, types and scrolls in your own apps,<br>
  plans long jobs, asks before risky steps and keeps a record of everything it did.
</p>

<p align="center">
  <img alt="Version 1.0.0" src="https://img.shields.io/badge/version-1.0.0-7a4dff">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-0a63e0">
  <img alt="Tested on Windows 11" src="https://img.shields.io/badge/tested%20on-Windows%2011-3ddc84">
  <img alt="1,536 tests" src="https://img.shields.io/badge/tests-1%2C536%20passing-3ddc84">
</p>

<p align="center">
  <a href="https://shunmukesh.github.io/Tobi/">Website</a> ·
  <a href="#why-tobi">Why Tobi</a> ·
  <a href="#what-tobi-does">What it does</a> ·
  <a href="#what-makes-tobi-different">Features</a> ·
  <a href="#tobi-next-to-skydive-and-noca">Compare</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#staying-in-control">Safety</a>
</p>

<p align="center">
  <img src="docs/images/setup-ready.png" width="640" alt="Tobi setup screen with the hat logo: Tobi is ready, with voice on this PC and ChatGPT ticked">
</p>

## Why Tobi

Most of what you do on a computer is small steps: open this, click that, copy it over there. Tobi does those steps for you while you say what you want in plain words.

- **It is yours.** Free, open source and MIT licensed. Read the code, change it, run it on your own PC.
- **It works where you work.** Tobi drives the apps already open on your own screen. No second machine, no container, no browser-only limits.
- **You choose the AI.** Use the ChatGPT plan you already have, your own API key, your own server or a model running on your computer.
- **You stay in charge.** It asks before anything that pays, deletes or sends, and one key stops it.
- **Nothing is hidden.** Every request leaves a record of exactly what was done.
- **It looks good.** One glossy glass design across every window.

## What Tobi does

Press <kbd>Ctrl</kbd> + <kbd>Space</kbd> and say or type what you want. Tobi takes one picture of your screen, asks the AI you chose what to do, then clicks, types and scrolls for you. It checks each step on the screen before it goes on.

<table>
  <tr>
    <td width="50%"><img src="docs/images/bar-typing.png" alt="The Tobi bar with a typed question"></td>
    <td width="50%"><img src="docs/images/bar-reply.png" alt="The Tobi bar showing a short answer with two bullet points"></td>
  </tr>
  <tr>
    <td align="center"><b>Ask</b> by voice or by typing</td>
    <td align="center"><b>Get an answer</b> or watch it work</td>
  </tr>
</table>

- **Voice on your PC.** Speech is turned into text on your computer. The sound is not saved or sent.
- **Any AI you like.** Sign in with ChatGPT, paste an API key (OpenAI, Google, OpenRouter, Vercel, DeepSeek), point it at your own OpenAI-compatible server, or run a local model.
- **Quick commands skip the AI.** "Scroll down", "open calculator" and similar run at once.
- **Answers as well as actions.** Ask what is on the screen and Tobi reads it and tells you.

<p align="center">
  <img src="docs/images/setup-ai.png" width="640" alt="Choose your AI: use ChatGPT, keep it on this PC, use an API key, or connect your own server">
</p>

## What makes Tobi different

| Feature                       | What you get                                                                                                                                                                      |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A plan for long requests**  | For a request with several steps, the AI sends its plan together with its first action. Tobi keeps the plan and reminds the AI of it at every later step. It costs no extra wait. |
| **A record of every request** | A small file per request lists what you asked, each action with its details, every approval and how it ended. Keys are blanked and pictures are not saved.                        |
| **A limit on runaway work**   | A request pauses after 60 actions and asks you before it continues.                                                                                                               |
| **Double-check results**      | Flip one switch and Tobi looks at the screen once more before it says it is done.                                                                                                 |
| **Automatic retry**           | If the AI service fails briefly before anything was done, Tobi asks again by itself. It never repeats a step that may already have happened.                                      |
| **Clear Windows messages**    | When Windows blocks a step, Tobi notices before it acts and tells you why.                                                                                                        |
| **Hears "Toby" too**          | "Hey Tobi", "Hey Toby" and "Tobie" all work.                                                                                                                                      |

<table>
  <tr>
    <td width="33%"><img src="docs/images/settings-ask.png" alt="Ask before settings: only when it matters, every click and keystroke, or never"></td>
    <td width="33%"><img src="docs/images/settings-ai.png" alt="Your AI settings: ChatGPT signed in, a list of models and a speed choice"></td>
    <td width="33%"><img src="docs/images/settings-voice.png" alt="Voice settings: voice on, language, and turn speech into text on this PC"></td>
  </tr>
  <tr>
    <td align="center">You decide when it asks</td>
    <td align="center">You pick the model</td>
    <td align="center">Voice stays on your PC</td>
  </tr>
</table>

## Tobi next to Skydive and NOCA

Looking for an open-source alternative to OpenAI Skydive, or a computer-use agent that runs on your own desktop? Here is how Tobi compares. The Skydive column comes from [OpenAI's announcement](https://openai.com/index/meet-skydive/) as it read on 18 December 2026. The NOCA column comes from [its repository](https://github.com/NVIDIA/NOCA).

|                             | Tobi                                                       | OpenAI Skydive                                                        | NVIDIA NOCA                                        |
| --------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------- |
| **Source code**             | Open, MIT                                                  | Part of the ChatGPT desktop app                                       | Open, Apache-2.0                                   |
| **Who can use it**          | Anyone with a ChatGPT sign-in, an API key or a local model | ChatGPT Pro outside the EEA, UK and Switzerland, and Business Premium | Researchers who set up Docker and a target machine |
| **Which AI**                | Your choice, including local models                        | The GPT-6 family                                                      | Your choice, none included                         |
| **What it controls**        | Your own screen                                            | Your own screen                                                       | A separate machine                                 |
| **How you ask**             | Voice or typing                                            | Voice or typing                                                       | Terminal commands                                  |
| **Asks before risky steps** | Yes                                                        | Yes                                                                   | Yes                                                |
| **Record of what it did**   | A file on your PC for every request                        | Kept by OpenAI when a safety check flags a concern                    | A full event log per task                          |
| **Plan for long jobs**      | Yes, sent with the first action                            | Not stated                                                            | Yes, a separate planner                            |

## Quick start

You need Windows 10 or 11, [Node.js](https://nodejs.org) 22.13 or newer and Git.

```sh
git clone https://github.com/shunmukesh/Tobi.git
cd Tobi
npm ci
```

Then double-click **Start-Tobi.cmd**, or run `npm start` from a normal (not administrator) terminal.

Setup walks you through the microphone, the screen and your AI. After that, press <kbd>Ctrl</kbd> + <kbd>Space</kbd> anywhere.

**Voice.** Speech on your PC uses the whisper.cpp speech engine in `vendor/whisper`. Build it with `npm run whisper`, which needs CMake and a C++ compiler. You can also type, or pick an AI that hears you directly.

**Tip.** Start Tobi as a normal user, not as administrator. `Start-Tobi.cmd` takes care of this for you.

## Things to try

| Say or type                                                                | What happens                        |
| -------------------------------------------------------------------------- | ----------------------------------- |
| `scroll down`                                                              | Runs at once, no AI needed          |
| `open calculator`                                                          | Opens the app                       |
| `Hey Tobi, what does this error mean?`                                     | Reads the screen and answers        |
| `Open Notepad, then type hello, after that select all and finally copy it` | Makes a plan, then works through it |

[All commands](docs/commands.md) · [Local models and voice](docs/local.md) · [Command line](docs/cli.md) · [Linux notes](docs/linux.md)

## Staying in control

- Tobi **asks first** before a step that pays, deletes, sends, runs, moves or agrees to something.
- Press <kbd>Esc</kbd>, say "Stop" or move the mouse to take over.
- Each picture of the screen goes only to the AI you chose.
- Every request leaves a record in the `records` folder of Tobi's data folder (`%APPDATA%\Tobi` on Windows), so you can always see what happened.

More in [SECURITY.md](SECURITY.md).

## How it works

```mermaid
flowchart LR
    You([You: voice or text]) --> Bar[Tobi bar]
    Bar -->|quick command| Act[Click, type, scroll]
    Bar -->|everything else| AI[[Your AI]]
    Screen[One picture of the screen] --> AI
    AI -->|actions, and a plan for long jobs| Guard{Risky?}
    Guard -->|yes| Ask[Ask you first]
    Guard -->|no| Act
    Ask --> Act
    Act --> Check[Check the screen changed]
    Check --> AI
    Act --> Record[(Record on your PC)]
```

Tobi is an [Electron](https://www.electronjs.org) app. [PRODUCT.md](PRODUCT.md) describes every feature and the rules it follows, and [DESIGN.md](DESIGN.md) describes the interface.

## For developers

```sh
npm test          # the test suite
npm run check     # formatting and tests
npm run design    # rebuild the design files after changing design/tokens.json
```

Colours, corners and spacing come from `design/tokens.json`. The glass look lives in `app/glass.css`.

## License

[MIT](LICENSE). Tobi is an independent project. Skydive and ChatGPT are products of OpenAI, and NOCA is a project of NVIDIA.
