# Changelog

## 0.14.1

- **Make a skill** from the welcome page: you can type the skill's name at once. The page took the keyboard back, so you had to click in the box first.

## 0.14.0

- **Debug into OpenVoiceOS too**: a breakpoint in a package's file stops there, as in the skill's own. F12 on a function from a package opens its file as Emkay runs it; click in the margin, F5, and see its variables. For when the bug isn't in your skill. Needs an Emkay with emkay-voice/emkay's debugger for packages.
- **`reboot` in Emkay Terminal** starts the Emkay in the panel again; your skill runs in it afterwards, and the open terminals are back.
- Emkay's panel stays where you put it, at the width you gave it, when you open a terminal.
- **Emkay's files** in the Explorer opens again: it was empty, also after *Refresh*, because Emkay's Python folder starts with two slashes and VS Code refuses that.

## 0.13.0

- **Markdown on the screen** (emkay-voice/ovos-gui-web#2): `markdown` among a page's blocks (`{"type": "markdown", "text": "# …"}`), and `"format": "markdown"` for a shown text – `self.gui["format"] = "markdown"` before `self.gui.show_text(…)`. Headings, lists, tables, links and pictures, drawn safely, never as HTML. The face preview uses ovos-gui-web 0.2.0a85.

## 0.12.0

- **Face packs** (#38): a face of your own for Emkay's screen – ovos-gui-web's `ovos-face/1`, JSON that runs no code.
  - **Emkay: New face pack…** writes `faces/<name>.json` in the skill (or the folder) to start from: Emkay's round eyes and smile, your colours.
  - **Emkay: Preview the face** (👁 on a face pack's editor) draws it next to the file with ovos-gui-web's own face (`media/ovos-gui-web`, `tools/vendor_gui_web.sh`), redrawn as you type, with buttons for listening, thinking, talking and every expression.
  - **Try it in Emkay** puts it on the Emkay next to the code (`ovos.face.set` with the pack inline); **Emkay's face again** gives the old one back.
  - A schema for `faces/*.json` and `pack.json`: completion and checks for the eyes, mouths, layout and colours.
- **Emkay: New skill** brings the template's pictures too: `icon.png` is in `template.js` as base64 and written byte for byte, so the README's icon is there.

## 0.11.0

- **Emkay's face and pages in your code** (#38). Emkay's screen is ovos-gui-web now (emkay-voice/emkay#369), and a skill can use its face and show pages of its own:
  - Completion for the face: every expression the screen draws in `ovos.face.expression` (`"name": "` → happy, proud, wink, laughing, look-up …), and the presets, eyes, mouths and colourways of `ovos.face.set`.
  - Completion for a page as data (`ovos-page/1`, shown as `SYSTEM_page`, or a skill's own `gui/web/<Page>.json`): the blocks after `"type": "` – heading, text, big, image, list, chips, row, buttons.
  - A hover on `ovos.face.expression`, `ovos.face.set` and `SYSTEM_page` / `ovos-page/1` says how they work.
  - Emkay Blocks' new *Face* and *Page* blocks come as snippets too (`emkay-face-…`, `emkay-page-…`), as every block does.
- **Emkay: New skill** answers with a happy face and its answer on a page (emkay-voice/ovos-skill-hello-example), so the face and the screen are there from the first skill. `tools/sync-template.mjs` leaves pictures out of `template.js` (it holds text).

## 0.10.4

- **Emkay: Start with a profile…** (#35): the dev Emkay set up for a test – one of emkay.ai's profiles (an age for the teachers, Emkay Light, a demo) or the project's own `.emkay/profile.json`, or several in `.emkay/profiles/`, kept in git so everyone tests against the same Emkay. No profile in the project yet? The list offers to make one. Each profile runs in its own storage; the status bar shows which one runs, and a click changes it. A profile can pin skills to a version, take them straight from GitHub, and pin Emkay itself (emkay-voice/emkay#344). Needs emkay-voice/emkay#342.

## 0.10.3

- **Emkay's files and `nano` work.** Emkay Code sent the file operation as `op`, which took the place of the order's own name (`term_fs`), so Emkay answered *no op "places"* / *no op "stat"*: the *Emkay's files* view stayed empty, *Browse Emkay's files* said *Unable to resolve workspace folder*, and `nano` couldn't open Emkay's files. It is `fs_op` now, and the order's name is always put last. Needs emkay-voice/emkay with `term_fs {fs_op}`.

## 0.10.2

- **Emkay: Browse Emkay's files in the Explorer** works with a fresh Emkay. Adding the folder restarts the extensions and the Emkay panel, and VS Code gave up on `emkay-live:/` (*Unable to resolve workspace folder*) before Emkay was ready again. The folder itself is now there at once; what is in it comes when Emkay is.

## 0.10.1

- **Emkay Code starts in vscode.dev again.** 0.10.0 left `terminal.js` and `emkayfiles.js` out of `dist/extension.js`, so in the browser it stopped at *cannot load module terminal.js* and every *Emkay:* command failed. They are in now, and `tools/build.mjs` stops if a file requires one that isn't bundled.

## 0.10.0

- **Emkay's files** (#29): a view in the Explorer with the Emkay next to your code – its **Skills** (`/opt/emkay/skills`), **Settings** (mycroft.conf and the skills' own), **Data**, OpenVoiceOS' own **Python** and **the whole file system** – to look around in and change. A click opens the file; a save goes through Emkay Terminal's overlay, so it is kept and survives an update, and mycroft.conf and other JSON are checked before they are saved. Right-click a skill: **Export to my workspace**, **Show my changes**, **Undo my changes** (in the Emkay terminal, so you see what happens); a file in it: **Compare with my copy**. **Emkay: Browse Emkay's files in the Explorer** adds it as a folder of its own – only when you ask. Your workspace stays yours. Needs Emkay Terminal turned on, behind Emkay's settings lock.
- **Emkay Terminal fits Emkay Code** (#27): `nano <file>` (and `edit`) opens VS Code's own editor on Emkay's file – the `emkay-live:` file system, read and written through the bridge, so a save goes through the terminal's overlay like nano's and survives an update – and a saved file in a skill offers **Reload it**, which runs `emkay skills reload` in the terminal. `file:line` in tracebacks, `ologs` and `grep` are links: to the skill in your workspace when the file is there, otherwise to Emkay's own file. `emkay export <skill>` puts the skill, with your changes, into the workspace as a folder, ready for a pull request. Needs emkay-voice/emkay's `term_fs` op and emkay-terminal 0.1.0a21.
- **Emkay Terminal** (#25): **Emkay: Open Emkay Terminal**, and the *Emkay Terminal* profile in the terminal panel's **+ ▾** – the same terminal as in Emkay's own panel ([emkay-voice/terminal](https://github.com/emkay-voice/terminal)), as a VS Code terminal. A pseudoterminal over the bridge to the Emkay panel (its `term_*` ops), so there is no process on your computer and it works in vscode.dev too. `clip` goes to VS Code's clipboard, `open` to a new tab, `download` asks where to save, and `upload` picks files. If the terminal isn't on in that Emkay, it offers to turn it on, behind Emkay's settings lock. Needs emkay-voice/emkay's `term_*` dev ops.
- **Emkay: Learn to code…** (#22) – Emkay Blocks' *Learn to code* lessons, solved in Python, and four that are only for Python (a function, golden utterances, your own tests with pytest, a dictionary). The Python itself is checked too: the lesson in the Explorer, *Check my solution* (Emkay tries the skill with the same runner as Blocks and says what failed), a hint ladder, and *Show me how* (the model solution beside your files).
- **Emkay: Add language** offers Swedish and Norwegian Bokmål too (sv-SE, nb-NO), the languages Emkay's skills got in emkay-voice/design#3.
- **Emkay: Install on one of my Emkays…** (#19): my.emkay.ai opens with your skill's GitHub repository, and you tick the Emkays of My Emkay that should have it – each installs it the next time it syncs. Like *Send to my Emkay*, only what is pushed goes. Needs emkay-voice/my#1 and emkay-voice/ovos-PHAL-plugin-sync#2.
- **Emkay: Connect to your Emkay Home…** – sign in on the house's page and allow it; then the house's names in the editor, the house's real home while you try a skill in the panel (its questions go to the house, its events come back), and **Emkay: Send the skill to the house**. 🏠 in the status bar. Needs emkay-voice/emkay-home's #/code page and emkay-voice/emkay's `house` ops.
- **Your house's names** (emkay-voice/blocks#51): with Emkay connected to an Emkay Home, a string on a line about the home offers the house's rooms, devices and scenes. Needs the `home` op from emkay-voice/emkay#159.

## 0.9.0

- **What happened?** under Emkay in its panel (#15): when a question is done, a line says how it went – **✓ Your skill answered** in green, or who answered instead (*Date time answered – not your skill*), **? Nobody understood it** or **✗ Something went wrong** – and how long it took. A tap unfolds the way it took: heard, understood (skill, intent, pipeline stage), fallbacks tried, answered. The same line goes to the Emkay output. It needs an Emkay from emkay-voice/emkay#157 on (app.emkay.ai has it).

## 0.8.0

- **Debug the skill in Emkay** (#13): breakpoints, step over/in/out, the variables and watch – VS Code's own debugger, for the skill as it runs in the Emkay panel, also in vscode.dev. F5 (or **Emkay: Debug the skill in Emkay**), set a breakpoint, say the sentence to Emkay, and it stops on your line; the DEV badge in Emkay says where. Emkay follows only the skill's own files, so OpenVoiceOS keeps its speed. Stopping needs JSPI in the browser (Chrome and Edge; newer Firefox and Safari) – without it, breakpoints are passed and noted.
- **Emkay: Evaluate in the skill…** – a Python expression with `self` the running skill (`self.settings`, `self.lang` …), without stopping it.
- The templates' `launch.json` has **Debug the skill in Emkay** first, so F5 works in the browser too.

## 0.7.0

- **Go to definition, hover, completion and parameter hints in the browser** (#10). vscode.dev has no Python environment, but the Emkay panel next to the code has one – ovos-workshop and the rest, in exactly the versions the skill runs with. So with Emkay running, Emkay Code asks it, and Jedi answers there: F12 on `OVOSSkill` opens ovos-workshop's own source (read-only), `self.` lists what a skill has, and `speak_dialog(` shows its parameters. Jedi is only fetched the first time, and only in Emkay's dev mode. In VS Code on a PC with Pylance, Pylance does this as before.
- **The way to the full setup** (#11). **Emkay: Open the skill in Codespaces** makes a codespace from the skill on GitHub (the template's dev container: Python, ovos-workshop, Pylance, the tests), and *Put it on GitHub* offers it at the end. On a PC, Emkay Code offers once to make a `.venv` with the skill installed (or to reopen in the template's dev container) – also as **Emkay: Set up Python for this skill…**.
- *New skill…*'s built-in template can be debugged (#12): in Codespaces or the dev container, F5 → **Debug the skill in OpenVoiceOS** runs OpenVoiceOS' skills service under the debugger, so a breakpoint in the skill stops when you say its sentence in `ovos-tui`; **Debug the tests** does the same for pytest. The templates on dev.emkay.ai have it too.

## 0.6.0

- **Help with the skill's own files** (#9), in vscode.dev as on a PC. In the skill's Python, Ctrl+click on `"hello.intent"` or `speak_dialog("hello")` opens the file under `locale/` (in your language first); hovering shows its lines and which languages have it. A squiggle when a `.intent`, `.dialog` or `.voc` the code names is missing in one of the skill's languages – the quick fix makes it (copied from a language that has it, to put in that language's words) and opens it – and a faint hint on a file in `locale/` that nothing uses. Hovering on `intent_handler`, `speak_dialog`, `get_response`, `ask_yesno`, `voc_match`, `settings`, `schedule_event` and `IntentBuilder` says what they do, in VS Code's language.
- **emkay-intent** – a snippet for a new intent handler; the quick fix then makes its `.intent` and `.dialog`.

## 0.5.0

- **Emkay: Put the skill on GitHub…** (#6). A skill kept in the browser goes on GitHub with your own sign-in – no account yet, and it shows you where to make one (free). Your own skill becomes a new public repository of yours, with the topics `openvoiceos` and `ovos-skill` (the Emkay gallery stays something you choose). Someone else's skill, opened from the store or See my skill, becomes your fork, with your changes on a branch of their own, made from exactly the version you started from – and Emkay Code offers to suggest them to the author as a pull request. A skill of your own from GitHub gets the changes on top. Afterwards it opens from GitHub, and the browser's copy is removed.
- **Emkay: Suggest my changes to the original…** – a pull request from your fork's branch, with a sentence of your own.
- *Only in this browser* in the status bar now asks how to keep the skill safe: on your computer or on GitHub. In VS Code on a PC, or with a folder open, *Put it on GitHub* is VS Code's own *Publish to GitHub*.
- In vscode.dev, a skill opened from GitHub says once that saving there is a commit.
- **Every block as a snippet** (emkay-voice/blocks#40). Type `emkay-` in a skill's Python: every block of Emkay Blocks is there, with the Python it writes. The functions it calls (`_show_text`, `_next_time` …) and its imports go in at the top of the file, where they aren't yet. Fetched from blocks.emkay.ai/snippets.json, which is made from the blocks themselves, and kept for when you're offline. The names and descriptions are in VS Code's language.

## 0.4.1

- Opening another skill kept in the browser closes the last one's files, as opening another folder would.
- code.emkay.ai installs Emkay Code from vscode.dev's Extensions view now (a profile of its own doesn't stick in vscode.dev); the README says so, and its icon shows on the Marketplace.

## 0.4.0

- **Emkay: Open the skill you came with** (#5). The Emkay store, See my skill and Emkay Blocks send you to code.emkay.ai with the skill on the clipboard (vscode.dev can't hand an extension a link). Here, the button in the status bar (for a few minutes after the start), the welcome or the command opens it: a skill from GitHub is fetched without an account, from its public repository, into your own copy in the browser; a skill from Blocks opens as before. In VS Code on a PC, a skill from GitHub is cloned with git.

## 0.3.1

- vscode.dev can't open a folder of an extension's own file system as the window's folder, so a skill kept in the browser no longer tries to: the window stays without a folder, the skill's files are in the Explorer's new **Your skill (in this browser)** view (new file, remove, save on my computer), and Emkay Code works on that skill. Opening vscode.dev again brings the last one back by itself.
- *New skill…*'s questions stay open when the walkthrough takes the focus.

## 0.3.0

- **From a link to writing a skill, with no folder to pick** (#5). In vscode.dev with nothing open, Emkay Code opens its walkthrough and offers *New skill…* (or the skill from Emkay Blocks) – the skill is kept in the browser, in Emkay Code's own storage (`emkay:/`), its files open, and Emkay starts next to them. *Only in this browser* in the status bar says where it is; **Emkay: Save the skill on my computer…** copies it to a folder on your computer and goes on working there (the browser's copy is then removed). **Emkay: Open a skill kept in this browser…** lists them, with a button to remove one, and next time Emkay Code offers to continue with the last one. VS Code on a PC works as before. Pairs with <https://code.emkay.ai> – vscode.dev with an Emkay profile.

## 0.2.2

- *New skill…* lists Emkay Blocks' examples – a counter, a dice, a quiz, bedtime stories, music, the house … – under their own heading, after the templates. Each comes from its own repository, which Blocks keeps in step, and has its `blocks.json`, so it opens as blocks again.

## 0.2.1

- **Emkay: Insert a block from Emkay Blocks…** – Emkay Blocks' function blocks (from the web, days until, today's date, remember …) are small Python functions, the same as a block you make in Blocks. Pick one, searching by what it does in your language, and it goes into the skill's `my_blocks.py` with what it does as its docstring, and its packages into `pyproject.toml`; call it as `my_blocks.<name>(self, …)`. The blocks come from [blocks.emkay.ai/library.json](https://blocks.emkay.ai/library.json).

## 0.2.0

- **Emkay Code** – the extension's new name (and id: `emkay-voice.emkay-code`). *Emkay Dev* is now what it is part of: making skills for Emkay, with blocks ([Emkay Blocks](https://blocks.emkay.ai)) or with code (this) – dev.emkay.ai. Until 0.1.9 the extension was `emkay-voice.emkay-dev`; uninstall that one.

## 0.1.9

- **A skill from [Emkay Blocks](https://blocks.emkay.ai)**: *Continue in Emkay Dev* in Blocks puts the skill on the clipboard, and in an empty folder Emkay Dev asks whether you come from Blocks – the skill's files go into the folder, `__init__.py` and `my_blocks.py` open, and Emkay starts next to them. With no folder open yet, the skill waits while you open one. Also *From Emkay Blocks* in *New skill…*, and **Emkay: Open a skill from Emkay Blocks…**, which takes the zip Blocks downloads too (emkay-voice/vscode-emkay#4).

## 0.1.8

- **Emkay: Show in See my skill**: puts your skill in [See my skill](https://dev.emkay.ai/gallery/) on dev.emkay.ai – it adds the topic `emkay-skill` to the skill's GitHub repository with your own GitHub sign-in, after asking, and tells you if the repository is private or not on GitHub yet. Run it again to take the skill away. Nothing made from a template is shown unless its owner asks for it.

## 0.1.7

- *New skill* offers a **PHAL plugin** template too (quiet hours: the device's voice down in the evening, up in the morning – over the bus, with its own settings). A plugin made from it is named `ovos-phal-plugin-<your words>`, with a `…Plugin` class, and runs in Emkay next to the code.

## 0.1.6

- **PHAL plugins** run in Emkay too: a folder whose `pyproject.toml` has an `opm.phal` entry point is started the way OpenVoiceOS' PHAL service starts a plugin – its validator is asked, it gets the bus and its `PHAL.<id>` settings – and every save restarts it. The output says which bus messages it handles. Plugins that only use the bus and the network work; ones that need the device's hardware (sound cards, GPIO, system services) can't in a browser.

## 0.1.5

- **Emkay: Get help** opens dev.emkay.ai's help, in VS Code's language: what to do when the skill doesn't answer or another skill does, where the tests and the log are, where to ask (OpenVoiceOS on Matrix, Emkay Dev's discussions) and where to read (OVOS' manual, the sentence template grammar).

## 0.1.4

- **Emkay: Add language…**: translates your skill's English into one of Emkay's languages – on your own device, in Emkay next to the code, with the models and the rules OpenVoiceOS' ovos-localize uses: `{slots}` are never touched, each `(a|b)` alternative is translated on its own, a line that does not come back whole is left out (and listed with the reason), and ovos-localize's checks run on the result. The first time, the language's model is downloaded (about 100–300 MB) and kept. It writes `locale/<language>/` and test sentences for it, and suggests OVOS' commit message for a machine's translation – have someone who speaks the language read it through.
- *New skill*: a template suggests its own name (quiz, web, screen), and every skill template ends with the sentence to try.
- The plain template is `emkay-voice/ovos-skill-hello-example` now; its `publish.yml` publishes the skills made from it.

## 0.1.3

- **Emkay: Send to my Emkay**: a QR code and a link that install the skill from GitHub on the Emkay you scan it with (a phone, a tablet…), with Update and Remove under menu → From GitHub there. It finds the repository from vscode.dev/github/… or from git, warns about changes not pushed yet, and offers *Publish to GitHub* when the skill is not on GitHub.

## 0.1.2

- *New skill* makes the skill in English and in your own language (Emkay's, else VS Code's), not in all twelve; more languages come later with *Add language*.
- The template's intents have 10+ sentences each, written with (a|b) alternatives, and pass OpenVoiceOS' translation checks (ovos-localize).
- After a run: where the tests are (the beaker on the left), and once a session a button that opens them.

## 0.1.1

- After a run, the output says which language Emkay speaks and gives a few sentences to try from your skill (the typing line shows one too). If the skill has no sentences in that language, it says so.
- Tests run only the sentences in Emkay's language; the rest are skipped, with the reason.
- New skills from the built-in template ask for Emkay Dev in their devcontainer.
- Works in vscode.dev, where Emkay is now allowed in the panel.

## 0.1.0

The first release: Emkay next to your code (`?dev`), *New skill* from the dev.emkay.ai templates, run on save, typing to Emkay, Emkay's log, golden utterances in the Testing view. All twelve of Emkay's languages.
