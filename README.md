# <img src='https://raw.githubusercontent.com/emkay-voice/code/main/media/icon.png' width='50' height='50' style='vertical-align:bottom'/> Emkay Code

Write an [OpenVoiceOS](https://openvoiceos.org) skill and talk to it a
second later. [Emkay](https://emkay.ai) – a full OpenVoiceOS that runs in a
web page – opens next to your code, runs your skill, and runs it again
every time you save. Works in VS Code on your PC, in Codespaces, and in the
browser: [vscode.dev](https://vscode.dev) and github.dev.

**👉 Getting started, step by step: <https://dev.emkay.ai/code>** – or
just go to **<https://code.emkay.ai>**: the first time it shows the three
clicks that install Emkay Code in vscode.dev, then you're writing a skill.

## What it does

- **Emkay: Learn to code…** – the lessons of [Emkay Blocks](https://blocks.emkay.ai)'
  *Learn to code*, solved in Python: pick one, and its start is a skill in
  the editor, the lesson a view in the Explorer. **Check my solution** puts
  the skill in Emkay, which says the lesson's sentences to it, listens, and
  says what failed – the same runner as in Blocks
  (`vendor/learn-runner.js`, a copy of Blocks' `learn/runner.js`:
  `node tools/sync-learn.mjs ../emkay-blocks`). A hint ladder ends in **Show
  me how**: the model solution beside your files, a diff of each one that
  differs. The lessons come from blocks.emkay.ai/learn/ (the setting
  `emkay.learn`), made by Blocks' CI from the same lessons.
- **No folder needed in the browser** – in vscode.dev with nothing open,
  Emkay Code opens its walkthrough, and *New skill…* (or a skill from
  Blocks) is kept in the browser, in Emkay Code's own storage (`emkay:/`),
  its files in the Explorer's *Your skill (in this browser)* view.
  *Only in this browser* in the status bar says so: clearing the
  browser's data removes it. **Emkay: Save the skill on my computer…**
  copies it to a folder on your computer (Chrome and Edge) and goes on
  there; **Emkay: Open a skill kept in this browser…** lists them. Next
  time, the last one comes back by itself.
- **Open in Emkay Code** in the [Emkay store](https://store.emkay.ai),
  [See my skill](https://dev.emkay.ai/gallery/) and Emkay Blocks puts the
  skill on the clipboard and opens code.emkay.ai; **Emkay: Open the skill
  you came with** (also in the status bar for a while after the start) opens
  it – from GitHub without an account, your own copy kept in the browser.
- **Emkay: Put the skill on GitHub…** – keeps a skill from the browser safe
  on GitHub, with your own account (it helps you make one): a new
  repository of yours, or – for someone else's skill – a fork with your
  changes on a branch, and **Emkay: Suggest my changes…** sends them to
  the author as a pull request. Then it opens from GitHub, anywhere.
- **Emkay: New skill…** – pick a template (a plain skill, a reading
  provider, …), name it, and get a working skill in the open folder. The
  templates come from [dev.emkay.ai](https://dev.emkay.ai), one repository
  each; without a connection, the plain skill built into the extension.
- **A skill from [Emkay Blocks](https://blocks.emkay.ai)** – *Continue in
  Emkay Code →* there puts the skill on the clipboard (and downloads it as a
  zip). Open an empty folder, and Emkay Code asks whether you come from
  Blocks: the same skill, with all its code, and Emkay next to it. Also in
  *New skill…* (*From Emkay Blocks*) and as **Emkay: Open a skill from
  Emkay Blocks…**, which takes the zip too. Your own blocks are in
  `my_blocks.py`; the blocks themselves in `blocks.json`.
- **The skill's own files, at hand** – in the Python, Ctrl+click on
  `"hello.intent"` or `speak_dialog("hello")` opens the file under
  `locale/`, and hovering shows its lines. A `.intent`, `.dialog` or `.voc`
  missing in one of the skill's languages gets a squiggle and a quick fix
  that makes it; *emkay-intent* writes a new intent handler. Hovering on
  `speak_dialog`, `intent_handler` and friends says what they do.
- **Go to definition and completion in the browser** – with Emkay running,
  F12, hover, completion and parameter hints ask Emkay, whose Python has
  the skill's packages (ovos-workshop …) in the versions it runs with.
- **Debug the skill in Emkay** – F5: breakpoints, stepping and the
  variables, for the skill as it runs in Emkay, in vscode.dev too (Chrome,
  Edge). A package's file (F12 opens it) takes breakpoints too, for a bug in
  OpenVoiceOS itself. **Emkay: Evaluate in the skill…** looks at `self.settings` and
  friends without stopping it.
- **Emkay Terminal** – **Emkay: Open Emkay Terminal**, or *Emkay Terminal*
  under **+ ▾** in the terminal panel: a shell into the Emkay next to your
  code ([emkay-voice/terminal](https://github.com/emkay-voice/terminal)) –
  `ls /opt/emkay/skills`, `ologs -f`, `bus watch`, `ovos-say-to "…"`, `python`,
  and `man` explains every command in plain words. It goes over the same bridge
  as the panel, so it works in vscode.dev too; `clip` copies to VS Code's
  clipboard, `open` opens a tab, `download` and `upload` save and pick files.
  `nano <file>` opens VS Code's own editor on Emkay's file (a save is kept, and
  offers to reload the skill), `file:line` in tracebacks and logs are links, and
  `emkay export <skill>` puts the skill into your workspace as a folder.
- **Emkay's files** – a view in the Explorer with the Emkay next to your code:
  its skills, settings (mycroft.conf), data and OpenVoiceOS' own Python, to
  look around in and change. Right-click a skill to export it into your
  workspace, see your changes or undo them; a file, to compare it with yours.
  The first time, it offers to turn the terminal on in Emkay.
- **The full setup when you want it** – **Emkay: Open the skill in
  Codespaces** (Pylance, tests and debugging in the template's dev
  container), or on a PC **Emkay: Set up Python for this skill…** (a
  `.venv` with the skill installed).
- **Emkay: Insert a block from Emkay Blocks…** – Blocks' function blocks
  (from the web, days until, today's date, remember …) are small Python
  functions, like a block you make in Blocks. Pick one – search by what it
  does, in your language – and it goes into the skill's `my_blocks.py`,
  its packages into `pyproject.toml`. Call it as `my_blocks.<name>(self, …)`.
- **Every block as a snippet** – type `emkay-` in a skill's Python and pick
  a block: when Emkay starts, every day at, when Emkay hears the wake word,
  when a setting is changed, write in the log, show, play … You get the
  Python the block writes in Emkay Blocks. The functions it calls and what it
  needs imported go in at the top of the file, where they aren't yet. The
  snippets are made from the blocks themselves (blocks.emkay.ai/snippets.json),
  with their names and descriptions in VS Code's language.
- **Emkay's face and pages** – in `ovos.face.expression` the expressions
  the screen draws come up as you type `"name": "` (happy, proud, wink,
  laughing, look-up …), in `ovos.face.set` its faces, eyes, mouths and
  colours, and in a page as data (`ovos-page/1`, shown as `SYSTEM_page`, or
  `gui/web/<Page>.json`) its blocks after `"type": "`. Hover over the message
  names to see how they work. The *Face* and *Page* blocks from Emkay Blocks
  are snippets too: `emkay-face-…`, `emkay-page-…`.
- **Face packs** – **Emkay: New face pack…** makes `faces/<name>.json`, a face
  of your own (`ovos-face/1`: eyes, mouth, where they sit, colours – data, no
  code). **Emkay: Preview the face** (👁 on the file) draws it next to the file
  with Emkay's own face renderer as you type, with buttons for listening,
  talking and every expression; **Try it in Emkay** puts it on the Emkay next
  to the code. The file gets completion and checks from its schema.
- **Emkay: Connect to your Emkay Home…** (or 🏠 in the status bar) – type
  the house's address; its page opens in your browser, you sign in and
  choose *Allow*, and you are back in VS Code, connected. The house lists
  it with your Emkays as "Emkay Code": remove it there to take the access
  back. Then:
  - **The house's names** – a string on a line about the home
    (`_home_set(self, "`, `ovos.home.find` …) offers the house's rooms,
    devices and scenes, the way the house calls them.
  - **The real home while you try** – the skill runs in the panel's Emkay,
    but what it asks the home (`ovos.home.find`, `set`, `scene.activate` …)
    goes to the house, and what happens in the home (a door opens, a button
    is pressed) comes onto the panel's bus as it happens. So you try against
    your own lights and doors without putting a half-made skill in the house.
  - **Emkay: Send the skill to the house** – when it's ready: the house
    installs it in its own OpenVoiceOS (which starts again for it).

  On a PC, Code trusts the house's own certificate (checked against the
  fingerprint its page shows). In vscode.dev, the browser must trust it
  already – the house's welcome page shows how.
- **Emkay: Install on one of my Emkays…** – my.emkay.ai opens with your
  skill's GitHub repository; tick the Emkays of
  [My Emkay](https://github.com/emkay-voice/my) that should have it (the
  bedroom one, the work PC), and each installs it the next time it syncs.
  Only what is pushed goes, and the repository must be public.
- **Emkay: Run the skill in Emkay** (<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>E</kbd>,
  or ▷ in the editor title) – Emkay opens in a panel next to the code and
  loads the skill from its files, the way ovos-core loads a skill from a
  folder. Its requirements are installed in Emkay. Saving a file of the
  skill runs it again.
- **Type to Emkay** in the line under the panel (or **Emkay: Say
  something…**, <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>S</kbd>), and hear the
  answer. What you said and what Emkay answered show in the **Emkay**
  output, with Emkay's log: your skill's lines (★, DEBUG too), OVOS' lines
  about loading skills and matching intents, and every warning and error.
- **Emkay: Test the skill** – the skill's golden utterances
  (`test/end2end/golden_utterances_<lang>.jsonl`) in VS Code's Testing
  view: ✓ when a sentence reaches your skill, ✗ with who took it
  instead. Judged by [ovos-routing-judge](https://pypi.org/project/ovos-routing-judge/),
  like [ovos-tui-client](https://github.com/andlo/ovos-tui-client) and the
  [Emkay store](https://store.emkay.ai)'s checks, so a sentence passes or
  fails the same in all three. Sentences in another language than Emkay
  speaks are skipped.
- **Emkay: Show in See my skill** – shows your skill in
  [See my skill](https://dev.emkay.ai/gallery/) on dev.emkay.ai, where
  others can try it and make their own copy: it puts the topic
  `emkay-skill` on the skill's (public) GitHub repository with your GitHub
  sign-in, after asking. Run it again to take the skill away. A skill made
  from a template is never shown by itself.
- **Emkay bus** output (setting `emkay.busLog`): every message on Emkay's
  bus.

The dev Emkay in the panel has its own storage: it never touches the Emkay
you use day to day.

## Settings

| Setting | |
|---|---|
| `emkay.url` | The Emkay to use (default `https://app.emkay.ai/`). An Emkay from your house (Emkay Home) or `http://localhost:8080/` work too. |
| `emkay.reloadOnSave` | Run the skill again on every save (default on). |
| `emkay.busLog` | Show every bus message in the "Emkay bus" output. |
| `emkay.templates` | Where *New skill* finds its templates. |

## Good to know

- Emkay runs OpenVoiceOS with Pyodide (WebAssembly). Pure-Python packages
  install fine; a native package without a WebAssembly build can't, and
  the skill says so when it loads.
- The microphone isn't available inside a VS Code panel: talk by typing.
  Sound out works – tap *Start* in Emkay once.
- The first start downloads OpenVoiceOS into the browser (a few minutes);
  after that it starts much faster.

## How it works

The panel frames Emkay with `?dev` and talks to it with `postMessage`
(Emkay's side: [`web/dev.js`](https://github.com/emkay-voice/emkay/blob/main/web/dev.js)
and [`py/emkay_mobile/dev.py`](https://github.com/emkay-voice/emkay/blob/main/py/emkay_mobile/dev.py)).
The extension is plain JavaScript using only the VS Code API, so the same
file runs on a PC and in a browser; `tools/build.mjs` puts it in one file
(`dist/extension.js`), as a web extension must be.

```
npm run sync-template   # template.js from ../emkay-skill-template
npm run build           # dist/extension.js
npm run package         # emkay-code-<version>.vsix
```

Part of [Emkay Dev](https://dev.emkay.ai) – making skills for Emkay, with blocks ([Emkay Blocks](https://blocks.emkay.ai)) or with code (this). Until 0.1.9 this extension was called Emkay Dev (`emkay-voice.emkay-dev`).
Apache 2.0.
