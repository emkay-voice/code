// Emkay Code – write an OpenVoiceOS skill and talk to it at once.
//
// Emkay (OpenVoiceOS in the browser, https://app.emkay.ai) runs in a panel
// next to your code, opened with ?dev. This extension sends it your skill as
// files (Emkay loads it the way ovos-core loads a skill from a folder), the
// sentences you type, and your golden utterances to test; Emkay sends back
// its log, its bus and the verdicts. See web/dev.js in emkay-voice/emkay for
// Emkay's side.
//
// Plain JavaScript and the VS Code API (plus vendor/qrcode.js for the QR
// code, MIT), no npm dependencies, so the same
// file runs in VS Code on a PC (Node) and in the browser (vscode.dev,
// github.dev; a web worker).
const vscode = require("vscode");
const template = require("./template.js");
const qrcode = require("./vendor/qrcode.js");   // qrcode-generator 1.4.4 (MIT, Kazuhiko Arase)
const skillFiles = require("./skillfiles.js");   // links, checks and hovers for the skill's own files (#9)
const codeHelp = require("./codehelp.js");   // go to definition, hover, completion – asked of Emkay (#10)
const faceHelp = require("./facehelp.js");   // the face and pages as data: completion and hovers (#38)
const facePacks = require("./facepacks.js");   // face packs: new, preview, try it in Emkay (#38)
const debugAdapter = require("./debugadapter.js");   // Debug the skill in Emkay (#13)
const house = require("./emkayhouse.js");   // Connect to your Emkay Home: its home while you try, Send to the house
const codeLearn = require("./codelearn.js");   // Learn to code: Emkay Blocks' lessons, in Python (#22)
const emkayTerminal = require("./terminal.js");   // Emkay Terminal as a VS Code terminal (#25)
const emkayFiles = require("./emkayfiles.js");   // Emkay's files, beside the workspace (#29)
const debugListeners = new Set();   // Emkay's debugger events (stopped, continued …), for the debug adapter
let refreshSkillFiles = () => {};
let warmCodeHelp = () => {};

const t = (msg, ...args) => vscode.l10n.t(msg, ...args);

/** @type {vscode.OutputChannel} */ let out;
/** @type {vscode.OutputChannel} */ let busOut;
/** @type {Panel | null} */ let panel = null;
/** @type {vscode.StatusBarItem} */ let status;
/** @type {vscode.StatusBarItem} */ let houseStatus;
/** @type {vscode.TestController} */ let tests;
let lastRun = null;   // {skillId, ok, problems} of the last load
let learnHooks = null;   // the Code Teacher hears what Emkay says (codelearn.js)
let toldTests = false;   // the "your tests are in the Testing view" note, once a session

// ------------------------------------------------------------------ helpers

function emkayUrl() {
  const base = vscode.workspace.getConfiguration("emkay").get("url") || "https://app.emkay.ai/";
  const u = new URL(base);
  u.searchParams.set("dev", "");
  // the profile the dev Emkay runs (emkay-voice/code#35): one of emkay.ai's by
  // its name, the project's own in the address itself; each its own storage
  if (profile?.site) u.searchParams.set("setup", profile.site);
  if (profile?.json) u.hash = `setup=${b64url(profile.json)}`;
  return u.toString().replace("dev=", "dev");
}

// ------------------------------------------------------------ profiles
/**
 * Start the dev Emkay with a profile (emkay-voice/code#35): emkay.ai's ready-
 * made ones (app.emkay.ai/setups/index.json) or the project's own –
 * `.emkay/profile.json`, or several in `.emkay/profiles/*.json` – kept in git,
 * so everyone who opens the project tests against the same Emkay. The choice
 * is kept per workspace; the project's file is read again at every start, so
 * an edit to it counts. The status bar says which one runs.
 */
/** @type {{label: string, site?: string, file?: string, json?: string} | null} */
let profile = null;
/** @type {vscode.StatusBarItem} */ let profileStatus;

function b64url(text) {
  return base64(new TextEncoder().encode(text)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The project's own profiles: [{label, file}] from .emkay/profile.json and .emkay/profiles/*.json. */
async function projectProfiles() {
  const found = [];
  for (const folder of vscode.workspace.workspaceFolders || []) {
    const one = vscode.Uri.joinPath(folder.uri, ".emkay", "profile.json");
    if (await exists(one)) found.push(one);
    const dir = vscode.Uri.joinPath(folder.uri, ".emkay", "profiles");
    try {
      for (const [name, type] of await vscode.workspace.fs.readDirectory(dir)) {
        if (type === vscode.FileType.File && name.endsWith(".json")) found.push(vscode.Uri.joinPath(dir, name));
      }
    } catch {}
  }
  const out = [];
  for (const uri of found) {
    let p = {};
    try { p = JSON.parse(await readText(uri) || "{}"); } catch {}
    out.push({ label: p.name || vscode.workspace.asRelativePath(uri), file: uri.toString() });
  }
  return out;
}

/** The chosen profile as it is now: the project's file read again. */
async function loadProfile(context) {
  const kept = context.workspaceState.get("emkay.profile") || null;
  profile = kept;
  if (kept?.file) {
    const text = await readText(vscode.Uri.parse(kept.file));
    try { profile = { ...kept, json: JSON.stringify(JSON.parse(text || "")) }; }
    catch (e) {
      vscode.window.showWarningMessage(t("Couldn't read the profile {0}: {1}",
        vscode.workspace.asRelativePath(vscode.Uri.parse(kept.file)), e.message));
      profile = null;
    }
  }
  setProfileStatus();
}

function setProfileStatus() {
  if (!profileStatus) return;
  profileStatus.text = `$(account) ${profile ? profile.label : t("No profile")}`;
  profileStatus.tooltip = profile ? t("The dev Emkay runs with the profile {0} – click to change", profile.label)
    : t("Start the dev Emkay with a profile…");
  profileStatus.command = "emkay.chooseProfile";
  if (panel || profile) profileStatus.show(); else profileStatus.hide();
}

async function chooseProfile(context) {
  const base = vscode.workspace.getConfiguration("emkay").get("url") || "https://app.emkay.ai/";
  const site = fetch(new URL("setups/index.json", base)).then((r) => (r.ok ? r.json() : { setups: [] }))
    .catch(() => ({ setups: [] }));
  const items = [{ label: `$(circle-slash) ${t("No profile – my dev Emkay")}`, pick: null }];
  const own = await projectProfiles();
  if (own.length) items.push({ label: t("In this project"), kind: vscode.QuickPickItemKind.Separator });
  for (const p of own) {
    items.push({ label: `$(file) ${p.label}`, description: vscode.workspace.asRelativePath(vscode.Uri.parse(p.file)), pick: p });
  }
  const list = (await site).setups || [];
  // a kiosk keeps nothing and locks itself: not one to develop in
  const usable = list.filter((p) => p.group !== "kiosk");
  if (usable.length) items.push({ label: t("On emkay.ai"), kind: vscode.QuickPickItemKind.Separator });
  for (const p of usable) {
    items.push({ label: `${p.icon || "$(globe)"} ${p.name}`, description: p.id, detail: p.description,
      pick: { label: p.name, site: p.id } });
  }
  if (!own.length) {
    items.push({ label: t("In this project"), kind: vscode.QuickPickItemKind.Separator },
      { label: `$(new-file) ${t("Make .emkay/profile.json for this project")}`, make: true });
  }
  const chosen = await vscode.window.showQuickPick(items,
    { placeHolder: t("Which Emkay should your skill be tested in?"), matchOnDescription: true });
  if (!chosen) return;
  if (chosen.make) return makeProfile(context);
  await context.workspaceState.update("emkay.profile", chosen.pick);
  await loadProfile(context);
  restartPanel(context);
}

/** An example .emkay/profile.json to start from, then chosen. */
async function makeProfile(context) {
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) return;
  const uri = vscode.Uri.joinPath(folder.uri, ".emkay", "profile.json");
  const lang = (vscode.env.language || "en").toLowerCase().startsWith("da") ? "da-DK" : "en-US";
  const example = { id: "my-skill-test", name: t("My skill, age 8"), lang, age: 8, base: "full", skills: { add: [] } };
  if (!(await exists(uri))) {
    await vscode.workspace.fs.writeFile(uri, new TextEncoder().encode(JSON.stringify(example, null, 1) + "\n"));
  }
  await vscode.window.showTextDocument(uri);
  await context.workspaceState.update("emkay.profile", { label: example.name, file: uri.toString() });
  await loadProfile(context);
  restartPanel(context);
}

/** The dev Emkay again, now with the profile (in its own storage). */
function restartPanel(context) {
  if (!panel) return void setProfileStatus();
  const old = panel;
  panel = null;
  old.view.dispose();
  openPanel(context);
}

/** bytes -> base64, in pieces (String.fromCharCode takes a limited number of arguments). */
function base64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function readText(uri) {
  try { return new TextDecoder().decode(await vscode.workspace.fs.readFile(uri)); } catch { return null; }
}

async function exists(uri) {
  try { await vscode.workspace.fs.stat(uri); return true; } catch { return false; }
}

// ------------------------------------------------------------ the skill

/**
 * @typedef {object} Skill
 * @property {vscode.Uri} root      the repository (workspace folder)
 * @property {vscode.Uri} folder    the package folder: __init__.py, locale/, ...
 * @property {string} skillId       "ovos-skill-hello.yourname"
 * @property {string[]} requirements
 */

/**
 * Find the skill in the workspace: the opm.skill entry point in
 * pyproject.toml (or setup.py) names its id and package, as for ovos-core.
 * Without one, the first __init__.py with an OVOSSkill in it.
 * @returns {Promise<Skill | null>}
 */
async function findSkill() {
  for (const root of skillRoots()) {
    let skillId = null, pkg = null, requirements = [], kind = "skill", entry = "";
    const pyproject = await readText(vscode.Uri.joinPath(root, "pyproject.toml"));
    if (pyproject) {
      const ep = pyproject.match(/\[project\.entry-points\.["']?opm\.skill["']?\]\s*\n\s*["']?([^"'=\s]+)["']?\s*=\s*["']([^"':]+)(?::[^"']*)?["']/);
      if (ep) { skillId = ep[1]; pkg = ep[2]; }
      // a PHAL plugin: "<plugin id>" = "<package>.<module>:<Class>"; Emkay
      // starts it from its package folder as the PHAL service would
      const phal = !ep && pyproject.match(/\[project\.entry-points\.["']?opm\.phal["']?\]\s*\n\s*["']?([^"'=\s]+)["']?\s*=\s*["']([^"':]+):([A-Za-z_][A-Za-z0-9_]*)["']/);
      if (phal) { skillId = phal[1]; pkg = phal[2].split(".")[0]; kind = "plugin"; entry = `${phal[2]}:${phal[3]}`; }
      const deps = pyproject.match(/^dependencies\s*=\s*\[([\s\S]*?)\]/m);
      if (deps) requirements = [...deps[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1]);
    }
    if (!skillId) {
      const setup = await readText(vscode.Uri.joinPath(root, "setup.py"));
      const ep = setup && setup.match(/["']([A-Za-z0-9._-]+\.[A-Za-z0-9_-]+)\s*=\s*([A-Za-z0-9_.]+)\s*:/);
      if (ep) { skillId = ep[1]; pkg = ep[2]; }
      // OVOS' setup.py template builds the entry point from its URL:
      // "<repo>.<owner>" = <repo with _>:<class>, the package being the repo root
      const url = !ep && setup && setup.match(/URL\s*=\s*["']https:\/\/github\.com\/([^/"']+)\/([^/"']+?)(?:\.git)?["']/);
      if (url) skillId = `${url[2].toLowerCase()}.${url[1].toLowerCase()}`;
    }
    const reqs = await readText(vscode.Uri.joinPath(root, "requirements.txt"));
    if (reqs) requirements.push(...reqs.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#") && !l.startsWith("-")));
    let folder = pkg ? vscode.Uri.joinPath(root, ...pkg.split(".")) : null;
    if (folder && !(await exists(vscode.Uri.joinPath(folder, "__init__.py")))) {
      folder = (await exists(vscode.Uri.joinPath(root, "__init__.py"))) ? root : null;
    }
    if (!folder) {
      const inits = await vscode.workspace.findFiles(new vscode.RelativePattern(root, "**/__init__.py"), "**/{node_modules,.venv,venv,build,dist,tests,test}/**", 50);
      for (const f of inits) {
        if (/OVOSSkill|MycroftSkill/.test((await readText(f)) || "")) { folder = vscode.Uri.joinPath(f, ".."); break; }
      }
    }
    if (!folder) continue;
    if (!skillId) {
      const name = folder.path.split("/").pop().replace(/_/g, "-");
      skillId = `${name}.dev`;
    }
    return { root, folder, skillId, kind, entry, requirements: [...new Set(requirements)] };
  }
  return null;
}

const SKIP_AT_ROOT = new Set(["test", "tests", "docs", "build", "dist", "node_modules", "venv", ".venv"]);

/** The skill's package folder as {relative path: base64}, as Emkay wants it. */
async function filesOf(folder) {
  const files = {};
  let total = 0;
  async function walk(dir, rel) {
    for (const [name, type] of await vscode.workspace.fs.readDirectory(dir)) {
      if (name === "__pycache__" || name.startsWith(".") || name.endsWith(".egg-info")) continue;
      // a skill whose package is the repository itself (the older layout):
      // its tests, docs and build output are not part of the skill
      if (!rel && type & vscode.FileType.Directory && SKIP_AT_ROOT.has(name)) continue;
      const uri = vscode.Uri.joinPath(dir, name);
      const path = rel ? `${rel}/${name}` : name;
      if (type & vscode.FileType.Directory) await walk(uri, path);
      else if (type & vscode.FileType.File) {
        const bytes = await vscode.workspace.fs.readFile(uri);
        total += bytes.length;
        if (total > 20e6) throw new Error(t("The skill folder is over 20 MB; leave big files (models, sounds) out of it."));
        files[path] = base64(bytes);
      }
    }
  }
  await walk(folder, "");
  return files;
}

/** "(hello|hi) from my [first] skill" -> "hello from my first skill": the first of each (a|b), [x] kept. */
function firstOption(line) {
  let s = line, prev;
  do { prev = s; s = s.replace(/\(([^()|]*)(\|[^()]*)?\)/g, "$1"); } while (s !== prev);
  return s.replace(/\[([^\[\]]*)\]/g, "$1").replace(/\s+/g, " ").trim();
}

/**
 * A new skill starts in English (what the rest of OpenVoiceOS reads) and in
 * the user's own language only; Emkay: Add language adds the others. A
 * template without en-US is left as it is.
 * @param {Record<string, Uint8Array>} files  path -> bytes
 * @param {string} lang  Emkay's language, else VS Code's ("da", "pt-br", "en")
 */
function keepLanguages(files, lang) {
  const tags = new Set();
  for (const p of Object.keys(files)) {
    const m = p.match(/(?:^|\/)locale\/([^/]+)\//);
    if (m) tags.add(m[1]);
  }
  const en = [...tags].find((x) => x.toLowerCase() === "en-us");
  if (!en) return files;
  const want = String(lang || "en").toLowerCase();
  const mine = [...tags].find((x) => x.toLowerCase() === want) ||
    [...tags].find((x) => x.toLowerCase().split("-")[0] === want.split("-")[0]);
  const keep = new Set([en.toLowerCase(), (mine || en).toLowerCase()]);
  const out = {};
  for (const [p, bytes] of Object.entries(files)) {
    const loc = p.match(/(?:^|\/)locale\/([^/]+)\//);
    if (loc && !keep.has(loc[1].toLowerCase())) continue;
    const gold = p.match(/golden_utterances_([^/]+)\.jsonl$/);
    if (gold && !keep.has(gold[1].toLowerCase())) continue;
    out[p] = bytes;
  }
  return out;
}

/**
 * A few sentences the skill answers in Emkay's language: the first line of
 * each locale/<lang>/*.intent, with padatious' (a|b) reduced to a.
 * @returns {Promise<string[] | null>} null when the skill has no folder for that language
 */
async function exampleSentences(folder, lang) {
  const locale = vscode.Uri.joinPath(folder, "locale");
  let dirs = [];
  try { dirs = (await vscode.workspace.fs.readDirectory(locale)).filter(([, ty]) => ty & vscode.FileType.Directory).map(([n]) => n); } catch { return null; }
  const want = lang.toLowerCase(), base = want.split("-")[0];
  const dir = dirs.find((d) => d.toLowerCase() === want) || dirs.find((d) => d.toLowerCase().split("-")[0] === base);
  if (!dir) return null;
  const out = [];
  for (const [name] of await vscode.workspace.fs.readDirectory(vscode.Uri.joinPath(locale, dir))) {
    if (!name.endsWith(".intent")) continue;
    const text = (await readText(vscode.Uri.joinPath(locale, dir, name))) || "";
    const line = text.split(/\r?\n/).map((l) => l.trim()).find((l) => l && !l.startsWith("#"));
    if (line) out.push(firstOption(line));
  }
  return out.slice(0, 3);
}

/** The skill's golden utterances: test/end2end/golden_utterances_<lang>.jsonl. */
async function goldenRows(skill) {
  const dir = vscode.Uri.joinPath(skill.root, "test", "end2end");
  const rows = [];
  let entries = [];
  try { entries = await vscode.workspace.fs.readDirectory(dir); } catch { return rows; }
  for (const [name] of entries) {
    const m = name.match(/^golden_utterances_(.+)\.jsonl$/);
    if (!m) continue;
    const text = (await readText(vscode.Uri.joinPath(dir, name))) || "";
    text.split(/\r?\n/).forEach((line, i) => {
      line = line.trim();
      if (!line || line.startsWith("#")) return;
      try {
        const row = JSON.parse(line);
        if (row.needs_manual) return;
        row.lang = row.lang || m[1];
        row.skill_id = row.skill_id || skill.skillId;
        rows.push({ row, file: vscode.Uri.joinPath(dir, name), line: i });
      } catch {}
    });
  }
  return rows;
}

// ------------------------------------------------------------ the panel

/** Emkay in a webview panel: a frame with Emkay (?dev) and a line to type in. */
class Panel {
  constructor(context) {
    this.context = context;
    this.ready = false;
    this.version = "";
    this.nextId = 1;
    this.waiting = new Map();
    this.readyWaiters = [];
    this.view = vscode.window.createWebviewPanel("emkay", "Emkay", { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true }, {
      enableScripts: true,
      retainContextWhenHidden: true,   // Emkay keeps running while the panel is hidden
    });
    this.view.iconPath = vscode.Uri.joinPath(context.extensionUri, "media", "icon.png");
    this.view.webview.html = this.html();
    this.view.onDidDispose(() => {
      if (panel === this) panel = null;   // a restart with a profile has made the next one already
      for (const w of this.waiting.values()) w.reject(new Error(t("Emkay was closed")));
      setStatus();
      setProfileStatus();
    });
    this.view.webview.onDidReceiveMessage((m) => this.onMessage(m));
  }

  html() {
    const url = emkayUrl();
    const origin = new URL(url).origin;
    const nonce = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    const L = {
      placeholder: t("Type what you would say, and press Enter"),
      starting: t("Emkay is starting – the first time takes a few minutes (it downloads OpenVoiceOS into this browser). Tap Start when it shows."),
      send: t("Send"),
      happened: t("What happened?"),
      yours: t("Your skill answered"),
      other: t("not your skill"),
      unmatched: t("Nobody understood it"),
      error: t("Something went wrong"),
    };
    return `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; frame-src ${origin}; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
<style>
  html, body { height: 100%; margin: 0; padding: 0; background: #000; color: #ddd; font: 13px system-ui, sans-serif; }
  body { display: flex; flex-direction: column; }
  iframe { flex: 1; border: 0; width: 100%; background: #000; }
  form { display: flex; gap: 6px; padding: 8px; background: var(--vscode-sideBar-background, #181818); }
  input { flex: 1; padding: 7px 10px; border-radius: 6px; border: 1px solid var(--vscode-input-border, #444);
    background: var(--vscode-input-background, #222); color: var(--vscode-input-foreground, #eee); font: inherit; }
  button { padding: 7px 14px; border: 0; border-radius: 6px; background: #22a7f0; color: #001018; font-weight: 600; cursor: pointer; }
  #note { padding: 4px 10px 8px; color: #8aa; font-size: 12px; background: var(--vscode-sideBar-background, #181818); }
  /* What happened? (emkay-voice/code#15): how each question went, newest first; a tap unfolds the way */
  #happened { background: var(--vscode-sideBar-background, #181818); padding: 0 10px 8px; max-height: 32vh; overflow-y: auto; }
  #happened > summary { cursor: pointer; color: #8aa; font-size: 12px; padding: 2px 0 6px; }
  #hlist details { border-left: 3px solid #4ade80; padding: 2px 8px; margin: 4px 0; font-size: 12px; color: #bbb; }
  #hlist details.yours { color: #7ee0a0; }
  #hlist details.unmatched { border-color: #f0b429; color: #f0b429; }
  #hlist details.error { border-color: #f08a8a; color: #f08a8a; }
  #hlist summary { cursor: pointer; }
  #hlist pre { margin: 4px 0; white-space: pre-wrap; font: 11px var(--vscode-editor-font-family, monospace); color: #aaa; }
</style></head><body>
<iframe id="emkay" src="${url}" allow="autoplay; microphone; fullscreen; screen-wake-lock"></iframe>
<form id="f"><input id="q" placeholder="${L.placeholder}" autocomplete="off"><button>${L.send}</button></form>
<div id="note">${L.starting}</div>
<details id="happened" open hidden><summary>${L.happened}</summary><div id="hlist"></div></details>
<script nonce="${nonce}">
  const vscode = acquireVsCodeApi();
  const frame = document.getElementById("emkay");
  const ORIGIN = ${JSON.stringify(origin)};
  let ready = false;
  const L = ${JSON.stringify(L)};
  // What happened? – the activity since the last question, and the skill being worked on
  let turn = [], mine = "";
  const short = (id) => String(id || "").replace(/\\.[^.]+$/, "");
  function step(ev) {
    const d = ev.data || {};
    switch (ev.type) {
      case "recognizer_loop:utterance": return "💬 “" + (d.utterances || [""])[0] + "”";
      case "ovos.intent.matched": return "🎯 " + short(d.skill_id) + ": " + String(d.intent_name || "").split(":").pop().replace(/\\.intent$/, "") + (d.pipeline_id ? "  (" + d.pipeline_id + ")" : "");
      case "question:query.response": return d.answer && !d.searching ? "📥 " + short(d.skill_id) : "";
      case "question:action": return "🏆 " + short(d.skill_id);
      case "complete_intent_failure": case "ovos.intent.unmatched": return "✗ —";
      case "mycroft.skill.handler.error": return "✗ " + (ev.skill_id || d.name || "") + ": " + (d.exception || d.error || "");
      case "speak": case "ovos.utterance.speak": return "🗣 “" + (d.utterance || "") + "”";
      default: return /^ovos\\.skills\\.fallback\\..*\\.start$/.test(ev.type) ? "↪ " + ev.type.slice(21, -6) : "";
    }
  }
  function happened(q) {
    const yours = !!mine && short(q.by && q.by.skill) === short(mine);
    const mark = { answered: "✓", unmatched: "?", error: "✗" }[q.outcome] || "·";
    const who = q.outcome !== "answered" ? L[q.outcome] : yours ? L.yours : (q.by_text || "") + (mine ? " – " + L.other : "");
    const box = document.createElement("details");
    box.className = q.outcome + (yours ? " yours" : "");
    const sum = document.createElement("summary");
    sum.textContent = mark + " “" + (q.text || "") + "” – " + who + (q.seconds != null ? " · " + (+q.seconds).toFixed(1) + " s" : "");
    const pre = document.createElement("pre");
    pre.textContent = turn.map(step).filter(Boolean).join("\\n");
    box.append(sum, pre);
    const list = document.getElementById("hlist");
    list.prepend(box);
    while (list.children.length > 30) list.lastChild.remove();
    document.getElementById("happened").hidden = false;
  }
  // Emkay cannot write first: it learns our origin from our first message
  const hello = setInterval(() => frame.contentWindow.postMessage({ emkayDev: 1, op: "hello" }, ORIGIN), 1000);
  addEventListener("message", (e) => {
    if (e.origin === ORIGIN && e.data && e.data.emkayDev === 1) {
      if (e.data.op === "hello" && e.data.ready && !ready) {
        ready = true; clearInterval(hello); document.getElementById("note").hidden = true;
      }
      if (e.data.op === "activity") {
        if (e.data.event && e.data.event.type === "recognizer_loop:utterance") turn = [];
        turn.push(e.data.event || {});
      } else if (e.data.op === "happened") happened(e.data);
      vscode.postMessage(e.data);
    } else if (e.data && e.data.mine !== undefined) {
      mine = e.data.mine;
    } else if (e.data && e.data.hint) {
      document.getElementById("q").placeholder = e.data.hint;
    } else if (e.data && e.data.toEmkay) {
      frame.contentWindow.postMessage({ emkayDev: 1, ...e.data.toEmkay }, ORIGIN);
    }
  });
  document.getElementById("f").onsubmit = (e) => {
    e.preventDefault();
    const q = document.getElementById("q");
    if (!q.value.trim()) return;
    vscode.postMessage({ typed: q.value.trim() });
    q.value = "";
  };
</script></body></html>`;
  }

  onMessage(m) {
    if (m.typed) return void say(m.typed);
    switch (m.op) {
      case "hello":
        if (m.ready && !this.ready) {
          this.ready = true;
          this.version = m.version || "";
          this.lang = m.lang || "";
          out.appendLine(t("Emkay is up{0}.", this.version ? ` (${this.version})` : "") +
            (this.lang ? " " + t("It speaks {0}.", this.lang) : ""));
          for (const r of this.readyWaiters.splice(0)) r();
          setStatus();
          warmCodeHelp();
          houseToPanel();
        }
        break;
      case "result": {
        const w = this.waiting.get(m.id);
        this.waiting.delete(m.id);
        if (w) m.ok ? w.resolve(m.result) : w.reject(new Error(m.error));
        break;
      }
      case "debug":
        for (const fn of debugListeners) fn(m);
        break;
      case "restarting": this.again(); break;   // `reboot` in Emkay Terminal
      case "term":   // Emkay Terminal (terminal.js, code#25)
        for (const fn of termListeners) fn(m);
        break;
      case "happened": {
        learnHooks?.onHappened(m);
        // how a question went, in the output too (code#15)
        const yours = !!lastRun && String(m.by?.skill || "").replace(/\.[^.]+$/, "") === lastRun.skillId.replace(/\.[^.]+$/, "");
        const mark = { answered: "✓", unmatched: "?", error: "✗" }[m.outcome] || "·";
        const who = m.outcome === "unmatched" ? t("Nobody understood it") : m.outcome === "error" ? t("Something went wrong")
          : yours ? t("Your skill answered") : `${m.by_text || ""}${lastRun ? ` – ${t("not your skill")}` : ""}`;
        out.appendLine(`${mark}  ${who}${m.seconds != null ? ` · ${(+m.seconds).toFixed(1)} s` : ""}`);
        break;
      }
      case "log": {
        const r = m.record;
        if (!r) break;
        const time = new Date(r.t * 1000).toLocaleTimeString();
        out.appendLine(`${time} ${r.level.padEnd(7)} ${r.mine ? "★ " : ""}${r.name}: ${r.msg}`);
        break;
      }
      case "bus":
        if (vscode.workspace.getConfiguration("emkay").get("busLog")) {
          try {
            const msg = JSON.parse(m.raw);
            busOut.appendLine(`${msg.type}  ${JSON.stringify(msg.data || {}).slice(0, 400)}`);
          } catch {}
        }
        onBus(m.raw);
        break;
    }
  }

  /** Wait until Emkay has booted (the first time: a few minutes). */
  /** Emkay starts again in the same panel: then the skill runs in it, and the terminals are back. */
  again() {
    this.ready = false;
    for (const w of this.waiting.values()) w.reject(new Error(t("Emkay: starting…")));
    this.waiting.clear();
    const skill = lastRun;
    lastRun = null;
    this.view.webview.html = this.html() + `<!-- ${Date.now()} -->`;   // the same text would not load again
    setStatus();
    this.whenReady().then(async () => {
      if (panel !== this) return;
      if (skill) await run(this.context, { quiet: true });
      emkayTerminal.again();
    }).catch(() => {});
  }

  whenReady() {
    return this.ready ? Promise.resolve() : new Promise((r) => this.readyWaiters.push(r));
  }

  /** One order to Emkay (see web/dev.js); resolves with its result. */
  async op(op, args = {}) {
    await this.whenReady();
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.waiting.set(id, { resolve, reject });
      this.view.webview.postMessage({ toEmkay: { ...args, op, id } });   // op last: an argument can't replace it
    });
  }
}

/** Emkay Terminal's sessions listen to "term" messages (terminal.js). */
const termListeners = new Set();

function openPanel(context) {
  if (!panel) panel = new Panel(context);
  else if (!panel.view.visible) panel.view.reveal(undefined, true);   // where it is: Beside would move it, and forget its width
  setStatus();
  setProfileStatus();
  return panel;
}

// ------------------------------------------------------- what Emkay says

/** Emkay's answers to a typed sentence go to the output, so you can read them too. */
function onBus(raw) {
  let msg;
  try { msg = JSON.parse(raw); } catch { return; }
  learnHooks?.onBus(msg);
  if (msg.type === "emkay.dev.house.ask") return void askHouse(msg.data || {});
  if (msg.type === "speak" || msg.type === "ovos.utterance.speak") {
    out.appendLine(`🗣  Emkay: ${msg.data?.utterance ?? ""}`);
  } else if (msg.type === "recognizer_loop:utterance") {
    out.appendLine(`🙂 ${t("You")}: ${(msg.data?.utterances || []).join(" / ")}`);
  } else if (msg.type === "mycroft.skill.handler.error") {
    out.appendLine(`✗  ${msg.data?.name || ""}: ${msg.data?.exception || msg.data?.error || ""}`);
    out.show(true);
  }
}

// --------------------------------------------------------------- commands

async function run(context, { quiet = false } = {}) {
  const skill = await findSkill();
  if (!skill) {
    const pick = await vscode.window.showWarningMessage(
      t("There is no skill in this folder yet. Make one?"), t("New skill…"));
    if (pick) await vscode.commands.executeCommand("emkay.newSkill");
    return;
  }
  const p = openPanel(context);
  setStatus("$(sync~spin) " + t("Emkay: starting…"));
  try {
    const files = await filesOf(skill.folder);
    if (!p.ready) out.appendLine(t("Waiting for Emkay to start…"));
    setStatus("$(sync~spin) " + t("Emkay: loading {0}", skill.skillId));
    const r = await p.op("load", { skillId: skill.skillId, files, requirements: skill.requirements,
                                    kind: skill.kind, entry: skill.entry });
    lastRun = { skillId: skill.skillId, ok: r.ok, problems: r.problems || [] };
    p.view.webview.postMessage({ mine: skill.skillId });   // What happened? marks it
    for (const line of r.log || []) out.appendLine("   " + line);
    if (r.ok && skill.kind === "plugin") {
      out.appendLine(t("✓ {0} runs in Emkay ({1} s). It handles: {2}", skill.skillId, r.seconds, (r.listens || []).join(", ") || "–"));
      out.appendLine("🔌 " + t("A plugin has no sentences of its own: talk to Emkay, or send it its messages with a skill, and watch the bus here."));
      if (!quiet) vscode.window.setStatusBarMessage(t("✓ {0} runs in Emkay", skill.skillId), 4000);
    } else if (r.ok) {
      out.appendLine(t("✓ {0} runs in Emkay ({1} s). Intents: {2}", skill.skillId, r.seconds, (r.intents || []).join(", ") || "–"));
      if (!quiet) vscode.window.setStatusBarMessage(t("✓ {0} runs in Emkay", skill.skillId), 4000);
      // what to say: in the language Emkay speaks, which is easy to get wrong
      if (p.lang) {
        const examples = await exampleSentences(skill.folder, p.lang);
        if (examples === null) {
          out.appendLine("⚠ " + t("Your skill has no sentences in {0}, the language Emkay speaks. Add locale/{0}/, or change Emkay's language in its settings.", p.lang));
          out.show(true);
        } else if (examples.length) {
          out.appendLine("💬 " + t("Emkay speaks {0}. Try saying: {1}", p.lang, examples.map((e) => `"${e}"`).join(" · ")));
          p.view.webview.postMessage({ hint: t("e.g. {0}", examples[0]) });
        }
      }
      out.appendLine("🧪 " + t("Test it: the beaker (Testing) in the bar on the left, or Ctrl+Shift+P → Emkay: Test the skill."));
      if (!quiet && !toldTests) {
        toldTests = true;
        vscode.window.showInformationMessage(t("✓ {0} runs in Emkay. Its test sentences are in the Testing view.", skill.skillId), t("Open tests"))
          .then((x) => x && vscode.commands.executeCommand("workbench.view.testing.focus"));
      }
    } else {
      out.appendLine(t("✗ {0} did not load:", skill.skillId));
      for (const p of r.problems || []) out.appendLine("   " + p);
      out.show(true);
      vscode.window.showErrorMessage(t("{0} did not load: {1}", skill.skillId, (r.problems || [])[0] || ""), t("Show Emkay's log"))
        .then((x) => x && out.show());
    }
  } catch (e) {
    out.appendLine("✗ " + e.message);
    vscode.window.showErrorMessage(e.message);
  } finally {
    setStatus();
  }
  await refreshTests();
}

async function say(text) {
  if (!panel) {
    vscode.window.showInformationMessage(t("Start Emkay first: Emkay: Run the skill in Emkay."));
    return;
  }
  out.show(true);
  await panel.op("say", { text });
}

async function stop() {
  if (!panel || !lastRun) return;
  await panel.op("unload", { skillId: lastRun.skillId });
  out.appendLine(t("{0} stopped; an installed copy (if any) answers again.", lastRun.skillId));
  lastRun = null;
}

// ------------------------------------------------------- send to my Emkay

/**
 * The workspace's GitHub repo: {owner, repo, ref}, or null. In vscode.dev
 * with a GitHub repo open (vscode-vfs://github/owner/repo) from the folder's
 * address; in a clone (Codespaces, VS Code on a PC) from .git/config's origin
 * and .git/HEAD's branch.
 */
async function githubOf(root) {
  if (root.scheme === "vscode-vfs" && /github/i.test(root.authority)) {
    const [, owner, repo] = root.path.split("/");
    if (owner && repo) return { owner, repo: repo.replace(/\+.*$/, ""), ref: "" };
  }
  const config = await readText(vscode.Uri.joinPath(root, ".git", "config"));
  const url = config && (config.match(/\[remote "origin"\][^[]*?url\s*=\s*(\S+)/) || [])[1];
  const gh = url && url.match(/github\.com[:/]([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+?)(?:\.git)?\/?$/);
  if (!gh) return null;
  const head = await readText(vscode.Uri.joinPath(root, ".git", "HEAD"));
  const branch = head && ((head.match(/ref: refs\/heads\/(.+)/) || [])[1] || "").trim();
  return { owner: gh[1], repo: gh[2], ref: branch || "" };
}

/** Files changed but not pushed, as VS Code's git sees them (null: can't tell, e.g. in vscode.dev). */
async function unpushed(root) {
  try {
    const ext = vscode.extensions.getExtension("vscode.git");
    if (!ext) return null;
    const api = (ext.isActive ? ext.exports : await ext.activate()).getAPI(1);
    const repo = api.repositories.find((r) => root.path.startsWith(r.rootUri.path));
    if (!repo) return null;
    const s = repo.state;
    return s.workingTreeChanges.length + s.indexChanges.length + (s.HEAD?.ahead || 0);
  } catch { return null; }
}

/**
 * The skill's GitHub repo ({owner, repo, ref}) when what is going to an
 * Emkay is on GitHub – an Emkay fetches it from there – else null, after
 * saying what to do: make a skill, publish it, or push what isn't pushed.
 */
async function pushedSkill(skill) {
  if (!skill) {
    vscode.window.showWarningMessage(t("There is no skill in this folder yet. Make one?"), t("New skill…"))
      .then((x) => x && vscode.commands.executeCommand("emkay.newSkill"));
    return null;
  }
  const gh = await githubOf(skill.root);
  if (!gh) {
    const publish = t("Publish to GitHub"), how = t("How?");
    const pick = await vscode.window.showInformationMessage(
      t("Your skill has to be on GitHub first: your Emkay fetches it from there."), publish, how);
    if (pick === publish) {
      vscode.commands.executeCommand("emkay.putOnGitHub").then(undefined, () =>
        vscode.env.openExternal(vscode.Uri.parse("https://dev.emkay.ai/#github")));
    } else if (pick === how) {
      vscode.env.openExternal(vscode.Uri.parse("https://dev.emkay.ai/#github"));
    }
    return null;
  }
  const waiting = await unpushed(skill.root);
  if (waiting) {
    const anyway = t("Send anyway");
    const pick = await vscode.window.showWarningMessage(
      t("You have changes that are not on GitHub yet ({0}). Your Emkay gets what is on GitHub – commit and push (Sync) first.", waiting),
      { modal: true }, anyway);
    if (pick !== anyway) return null;
  }
  return gh;
}

/**
 * Emkay: Send to my Emkay (emkay-voice/emkay#49): a QR code and a link,
 * app.emkay.ai/?install=github:owner/repo, that the device's camera (or the link) opens in
 * Emkay, which shows the skill and installs it from GitHub after a tap.
 * Only what is pushed goes, and the repo must be public: Emkay fetches it
 * from GitHub without a login.
 */
async function sendToEmkay(context) {
  const skill = await findSkill();
  const gh = await pushedSkill(skill);
  if (!gh) return;
  const base = new URL(vscode.workspace.getConfiguration("emkay").get("url") || "https://app.emkay.ai/");
  base.search = "";
  base.searchParams.set("install", `github:${gh.owner}/${gh.repo}${gh.ref ? `@${gh.ref}` : ""}`);
  const link = base.toString().replace("%3A", ":").replace(/%2F/g, "/").replace("%40", "@");
  const qr = qrcode(0, "M");
  qr.addData(link);
  qr.make();
  const svg = qr.createSvgTag({ cellSize: 6, margin: 3, scalable: true });
  const view = vscode.window.createWebviewPanel("emkaySend", t("Send to my Emkay"),
    { viewColumn: vscode.ViewColumn.Beside, preserveFocus: false }, { enableScripts: true });
  view.iconPath = vscode.Uri.joinPath(context.extensionUri, "media", "icon.png");
  const nonce = Math.random().toString(36).slice(2);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  view.webview.html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; script-src 'nonce-${nonce}';">
<style>
  body { font: 14px system-ui, sans-serif; color: var(--vscode-foreground); padding: 24px; max-width: 520px; margin: auto; text-align: center; }
  .qr { background: #fff; border-radius: 16px; padding: 12px; width: 280px; height: 280px; margin: 18px auto; }
  .qr svg { width: 100%; height: 100%; }
  h1 { font-weight: 400; font-size: 22px; } .repo { font-weight: 600; font-size: 16px; }
  p { line-height: 1.5; } .small { opacity: .75; font-size: 12px; }
  code { word-break: break-all; }
  button { padding: 8px 16px; border: 0; border-radius: 6px; background: var(--vscode-button-background); color: var(--vscode-button-foreground); cursor: pointer; }
</style></head><body>
<h1>${esc(t("Send to my Emkay"))}</h1>
<div class="repo">${esc(`${gh.owner}/${gh.repo}`)}${gh.ref ? ` · ${esc(gh.ref)}` : ""}</div>
<div class="qr">${svg}</div>
<p><b>${esc(t("Scan it with the camera on the phone or tablet that runs Emkay – or open the link there."))}</b><br>${esc(t("Emkay opens and shows your skill. Tap Install – it stays on that Emkay, and Update in menu → From GitHub fetches your newest version."))}</p>
<p><code id="link">${esc(link)}</code><br><br><button id="copy">${esc(t("Copy link"))}</button></p>
<p class="small">${esc(t("The repository must be public, and only what you have pushed to GitHub goes to your Emkay."))}</p>
<script nonce="${nonce}">
  const vscode = acquireVsCodeApi();
  document.getElementById("copy").onclick = () => vscode.postMessage({ copy: true });
</script></body></html>`;
  view.webview.onDidReceiveMessage(async (m) => {
    if (m.copy) {
      await vscode.env.clipboard.writeText(link);
      vscode.window.setStatusBarMessage(t("Copied"), 3000);
    }
  });
  out.appendLine("📱 " + t("Send to my Emkay") + ": " + link);
}

/**
 * Emkay: Install on one of my Emkays (emkay-voice/code#19): my.emkay.ai in
 * the browser, with the skill's GitHub address. There you tick the Emkays of
 * My Emkay that should have it – the bedroom one, the work PC – and each
 * installs it from GitHub the next time it syncs. Like Send to my Emkay,
 * only what is pushed goes.
 */
async function installOnMyEmkays() {
  const skill = await findSkill();
  const gh = await pushedSkill(skill);
  if (!gh) return;
  const pyproject = (await readText(vscode.Uri.joinPath(skill.root, "pyproject.toml"))) || "";
  const name = (pyproject.match(/^name\s*=\s*["']([^"']+)["']/m) || [])[1] || gh.repo;
  // only characters a link keeps as they are (VS Code may encode the rest): my.emkay.ai makes the rest of it
  const hash = `install=github:${gh.owner}/${gh.repo}${gh.ref ? `@${gh.ref}` : ""}&skill=${name}`;
  vscode.env.openExternal(vscode.Uri.parse(`https://my.emkay.ai/#${hash}`));
  out.appendLine(`📲 ${t("Install on one of my Emkays")}: ${gh.owner}/${gh.repo}`);
}

// ------------------------------------------------------- See my skill

const GALLERY_TOPIC = "emkay-skill";
const GALLERY_URL = "https://dev.emkay.ai/gallery/";

/**
 * Emkay: Show in See my skill (emkay-voice/dev#2): puts the topic
 * emkay-skill on the skill's GitHub repository, so dev.emkay.ai/gallery
 * finds it at its next build (every six hours) – or takes it off again.
 * Only the owner can: it is the owner's own GitHub login (VS Code's GitHub
 * sign-in, scope public_repo) that changes the repository's topics. A
 * repository made from a template does not get the topic by itself, so
 * nothing shows up unless its owner asks for it here or on GitHub.
 */
async function showInGallery() {
  const skill = await findSkill();
  if (!skill) {
    vscode.window.showWarningMessage(t("There is no skill in this folder yet. Make one?"), t("New skill…"))
      .then((x) => x && vscode.commands.executeCommand("emkay.newSkill"));
    return;
  }
  const gh = await githubOf(skill.root);
  if (!gh) {
    const publish = t("Publish to GitHub"), how = t("How?");
    const pick = await vscode.window.showInformationMessage(
      t("Your skill has to be on GitHub first: See my skill finds it there."), publish, how);
    if (pick === publish) {
      vscode.commands.executeCommand("emkay.putOnGitHub").then(undefined, () =>
        vscode.env.openExternal(vscode.Uri.parse("https://dev.emkay.ai/#github")));
    } else if (pick === how) {
      vscode.env.openExternal(vscode.Uri.parse("https://dev.emkay.ai/#github"));
    }
    return;
  }
  const name = `${gh.owner}/${gh.repo}`;
  const onGitHub = t("Open on GitHub"), openGallery = t("Open See my skill");
  const fail = (why) => vscode.window.showErrorMessage(
    t("Could not change the topics of {0} on GitHub ({1}). You can do it yourself: the ⚙ next to About on its page, topic emkay-skill.", name, why), onGitHub)
    .then((x) => x && vscode.env.openExternal(vscode.Uri.parse(`https://github.com/${name}`)));
  let session;
  try {
    session = await vscode.authentication.getSession("github", ["public_repo"], { createIfNone: true });
  } catch (e) {
    return;   // the sign-in was cancelled
  }
  const api = async (method, body) => {
    const r = await fetch(`https://api.github.com/repos/${name}${body ? "/topics" : ""}`, {
      method,
      headers: { accept: "application/vnd.github+json", authorization: `Bearer ${session.accessToken}`,
                 "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) throw new Error(r.status === 404 || r.status === 403 ? t("only its owner can") : `HTTP ${r.status}`);
    return r.json();
  };
  let repo;
  try { repo = await api("GET"); } catch (e) { return fail(e.message); }
  if (repo.private) {
    vscode.window.showWarningMessage(
      t("{0} is private. See my skill only shows public repositories – make it public on GitHub first (Settings → Danger Zone).", name), onGitHub)
      .then((x) => x && vscode.env.openExternal(vscode.Uri.parse(`https://github.com/${name}/settings`)));
    return;
  }
  const topics = repo.topics || [];
  if (topics.includes(GALLERY_TOPIC)) {
    const away = t("Take it away");
    const pick = await vscode.window.showInformationMessage(
      t("{0} is in See my skill already (it shows up within a few hours of being added).", name), openGallery, away);
    if (pick === openGallery) vscode.env.openExternal(vscode.Uri.parse(GALLERY_URL));
    if (pick !== away) return;
    try { await api("PUT", { names: topics.filter((x) => x !== GALLERY_TOPIC) }); } catch (e) { return fail(e.message); }
    vscode.window.showInformationMessage(t("{0} is taken away from See my skill – gone at its next build, within a few hours.", name));
    out.appendLine("🖼 " + t("Taken away from See my skill: {0}", name));
    return;
  }
  const show = t("Show it");
  const ok = await vscode.window.showInformationMessage(
    t("Show {0} in See my skill on dev.emkay.ai?", name),
    { modal: true, detail: t("Everyone can then see it, try it in their Emkay and make their own copy of it – ready or not; it is marked as not tested. It gets the topic emkay-skill on GitHub, and you can take it away again at any time.") },
    show);
  if (ok !== show) return;
  try { await api("PUT", { names: [...topics, GALLERY_TOPIC] }); } catch (e) { return fail(e.message); }
  out.appendLine("🖼 " + t("Shown in See my skill: {0}", name));
  vscode.window.showInformationMessage(
    t("Done: {0} shows up in See my skill within a few hours.", name), openGallery)
    .then((x) => x && vscode.env.openExternal(vscode.Uri.parse(GALLERY_URL)));
}

// ------------------------------------------------------------------ tests

/** The golden utterances as VS Code tests: the Testing view, ✓ and ✗ in the file. */
async function refreshTests() {
  const skill = await findSkill();
  tests.items.replace([]);
  if (!skill) return;
  const rows = await goldenRows(skill);
  const byLang = new Map();
  for (const r of rows) {
    if (!byLang.has(r.row.lang)) {
      const item = tests.createTestItem(`lang:${r.row.lang}`, r.row.lang, r.file);
      byLang.set(r.row.lang, item);
      tests.items.add(item);
    }
    const item = tests.createTestItem(`${r.row.lang}:${r.line}`, `“${r.row.utterance}”`, r.file);
    item.range = new vscode.Range(r.line, 0, r.line, 0);
    item.description = r.row.intent_label || "";
    item.row = r.row;
    byLang.get(r.row.lang).children.add(item);
  }
}

async function runTests(request, token, context) {
  const run = tests.createTestRun(request);
  const queue = [];
  const add = (item) => (item.row ? queue.push(item) : item.children.forEach(add));
  (request.include || [...gather(tests.items)]).forEach(add);
  if (!panel || !lastRun) await vscode.commands.executeCommand("emkay.run");
  if (!panel) { run.end(); return; }
  // "test everything": the sentences of the language Emkay speaks (padatious
  // has learned only those); a language picked in the Testing view still runs
  if (!request.include && panel.lang) {
    const mine = (l) => String(l).split("-")[0].toLowerCase() === panel.lang.split("-")[0].toLowerCase();
    const others = queue.filter((item) => !mine(item.row.lang)).length;
    if (others && others < queue.length) {
      queue.splice(0, queue.length, ...queue.filter((item) => mine(item.row.lang)));
      out.appendLine(t("Testing the sentences in {0}, the language Emkay speaks; change Emkay's language in its settings to test another.", panel.lang));
    }
  }
  out.appendLine(t("Testing {0} sentences…", queue.length));
  let passed = 0, skipped = 0;
  for (const item of queue) {
    if (token.isCancellationRequested) break;
    run.started(item);
    const t0 = Date.now();
    try {
      const v = await panel.op("test", { row: item.row });
      const said = (v.spoke || []).join(" ");
      const mark = { pass: "✓", skipped: "–" }[v.status] || "✗";
      const line = `${mark} [${item.row.lang}] “${item.row.utterance}” → ${v.detail}${said ? `  🗣 ${said}` : ""}`;
      out.appendLine(line);
      run.appendOutput(line + "\r\n", undefined, item);
      if (v.status === "skipped") { skipped++; run.skipped(item); }
      else if (v.status === "pass") { passed++; run.passed(item, Date.now() - t0); }
      else run.failed(item, new vscode.TestMessage(v.detail), Date.now() - t0);
    } catch (e) {
      run.errored(item, new vscode.TestMessage(e.message));
    }
  }
  out.appendLine(t("{0} of {1} passed.", passed, queue.length - skipped) +
    (skipped ? " " + t("{0} skipped: not in the language Emkay speaks ({1}).", skipped, panel.lang || "?") : ""));
  run.end();
}

function* gather(collection) { for (const [, item] of collection) yield item; }

// ------------------------------------------------------------- new skill

/**
 * The templates to choose from: dev.emkay.ai/templates/index.json (made from
 * emkay-voice/dev's templates.json, one repository per template), or – when
 * that can't be reached – the plain skill built into the extension.
 * @returns {Promise<{id, kind, icon, repo, name, description, url?, builtIn?}[]>}
 */
async function templates() {
  const base = vscode.workspace.getConfiguration("emkay").get("templates") || "https://dev.emkay.ai/templates/";
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(new URL("index.json", base), { signal: ctl.signal });
    clearTimeout(timer);
    if (r.ok) {
      const list = await r.json();
      if (Array.isArray(list) && list.length) return list.map((x) => ({ ...x, url: new URL(x.url || `${x.id}.json`, base).toString() }));
    }
  } catch {}
  return [{ id: "skill", kind: "skill", icon: "👋", repo: "emkay-voice/ovos-skill-hello-example", builtIn: true,
            name: { en: "A plain skill", da: "En almindelig skill" },
            description: { en: "Say a sentence, get an answer – the smallest skill there is.",
                           da: "Sig en sætning, få et svar – den mindste skill der findes." } }];
}

const inLang = (o) => {
  const l = (vscode.env.language || "en").toLowerCase();
  return (o && (o[l] ?? o[l.split("-")[0]] ?? o.en)) || "";
};

/** A template's files with the new skill's names filled in: {path: Uint8Array}. */
/** The names a template gets: a skill's (template.names), or a PHAL plugin's –
 *  ovos-phal-plugin-<words>, its entry point named the same, a …Plugin class. */
function namesFor(tpl, name, author) {
  const n = template.names(name, author);
  if (tpl.kind !== "plugin") return n;
  const words = n.name.replace(/^ovos-skill-/, "").replace(/^ovos-phal-plugin-/, "").split("-").filter(Boolean);
  const pkg = `ovos-phal-plugin-${words.join("-")}`;
  const Words = words.map((w) => w[0].toUpperCase() + w.slice(1));
  return { ...n, name: pkg, module: pkg.replace(/-/g, "_"), id: pkg,
           Class: Words.join("") + "Plugin", Title: Words.join(" "), repo: `${author}/${pkg}` };
}

async function templateFiles(tpl, name, author) {
  const n = namesFor(tpl, name, author);
  const fill = (s) => s.replace(/\{\{(\w+)\}\}/g, (m, k) => n[k] ?? m);
  const out = {};
  if (tpl.builtIn) {
    return template.render({ name, author });
  }
  const r = await fetch(tpl.url);
  if (!r.ok) throw new Error(t("Could not fetch the template ({0}).", r.status));
  const bundle = await r.json();
  for (const [p, f] of Object.entries(bundle.files)) {
    out[fill(p)] = f.text !== undefined ? new TextEncoder().encode(fill(f.text))
      : Uint8Array.from(atob(f.b64), (c) => c.charCodeAt(0));
  }
  return out;
}

// --------------------------------------------- a skill from Emkay Blocks

// Emkay Blocks (https://blocks.emkay.ai, emkay-voice/code#4) makes a
// normal skill from blocks. "Continue in Emkay Code" there puts it on the
// clipboard as {emkayBlocksSkill: 1, name, files: {path: text}} and downloads
// the same files as a zip; here they become the files of the folder. With no
// folder open yet, the skill waits in globalState while one is opened.
const WAITING = "emkay.fromBlocks";

/** The skill on the clipboard, if it is one from Emkay Blocks. */
async function blocksOnClipboard() {
  try {
    const j = JSON.parse(await vscode.env.clipboard.readText());
    if (j && j.emkayBlocksSkill && j.files && typeof j.files === "object") return j;
  } catch {}
  return null;
}

// ------------------------------------------- the skill you came with
// The Emkay store, See my skill and Emkay Blocks send you to code.emkay.ai with
// the skill on the clipboard – vscode.dev can't hand an extension a link (#5):
// {emkaySkill: 1, repo: "owner/repo", ref?, name?} for a skill on GitHub,
// fetched without an account, or Blocks' {emkayBlocksSkill: 1, …}.

/** The skill on the clipboard: one from GitHub or from Emkay Blocks, or null. */
async function chosenOnClipboard() {
  try {
    const j = JSON.parse(await vscode.env.clipboard.readText());
    if (j && j.emkaySkill && /^[\w.-]+\/[\w.-]+$/.test(j.repo || "")) return j;
    if (j && j.emkayBlocksSkill && j.files && typeof j.files === "object") return j;
  } catch {}
  return null;
}

/**
 * A public GitHub repository's files, {files: {path: bytes}, sha, ref}, with no
 * account: its commit and tree from GitHub's API, the files from
 * raw.githubusercontent.com.
 */
async function fetchRepo(repo, ref, progress) {
  const api = `https://api.github.com/repos/${repo}`;
  if (!ref) {
    const r = await fetch(api);
    if (!r.ok) throw new Error(t("{0} is not on GitHub, or not public ({1}).", repo, r.status));
    ref = (await r.json()).default_branch;
  }
  // the exact commit: Put it on GitHub builds on it (a fork's branch, a pull request)
  const c = await fetch(`${api}/commits/${encodeURIComponent(ref)}`);
  if (!c.ok) throw new Error(t("{0} is not on GitHub, or not public ({1}).", repo, c.status));
  const commit = await c.json();
  const r = await fetch(`${api}/git/trees/${commit.commit.tree.sha}?recursive=1`);
  if (!r.ok) throw new Error(t("{0} is not on GitHub, or not public ({1}).", repo, r.status));
  const blobs = (await r.json()).tree.filter((x) => x.type === "blob" && !x.path.startsWith(".git/"));
  if (blobs.reduce((n, x) => n + (x.size || 0), 0) > 20e6) throw new Error(t("{0} is too big to open here (over 20 MB).", repo));
  const files = {}, queue = [...blobs];
  let done = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const x = queue.shift();
      const url = `https://raw.githubusercontent.com/${repo}/${commit.sha}/${x.path.split("/").map(encodeURIComponent).join("/")}`;
      const f = await fetch(url);
      if (!f.ok) throw new Error(`${x.path}: HTTP ${f.status}`);
      files[x.path] = new Uint8Array(await f.arrayBuffer());
      progress?.(++done, blobs.length);
    }
  }));
  return { files, sha: commit.sha, ref };
}

/** Emkay: Open the skill you came with – from the clipboard: Blocks' skill, or one from GitHub. */
async function openChosen(context) {
  const chosen = await chosenOnClipboard();
  if (!chosen) {
    vscode.window.showInformationMessage(t("There is no skill on the clipboard. Click Open in Emkay Code in the Emkay store, See my skill or Emkay Blocks again – then this."));
    return;
  }
  if (chosen.emkayBlocksSkill) return fromBlocks(context);
  const name = chosen.repo.split("/")[1];
  if (!isWeb()) {
    // VS Code on a PC: a real clone, with git
    await vscode.env.clipboard.writeText("");
    await vscode.commands.executeCommand("git.clone", `https://github.com/${chosen.repo}`);
    return;
  }
  let got;
  try {
    got = await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: t("Fetching {0} from GitHub…", chosen.repo) },
      (p) => fetchRepo(chosen.repo, chosen.ref, (n, of) => p.report({ message: `${n}/${of}`, increment: 100 / of })));
  } catch (e) {
    vscode.window.showErrorMessage(t("Could not fetch {0}: {1}", chosen.repo, e.message || String(e)));
    return;
  }
  await vscode.env.clipboard.writeText("");
  cameButton?.dispose();
  const files = got.files;
  const main = Object.keys(files).filter((p) => p.endsWith("__init__.py") && !/(^|\/)tests?\//.test(p))
    .sort((a, b) => a.split("/").length - b.split("/").length)[0];
  await openNewBrowserSkill(context, name, files, {
    open: main ? [main] : [],
    message: t("{0} is here – your own copy, kept in this browser. Emkay starts next to it now: try it, change it, make it yours.", chosen.name || name),
    origin: { repo: chosen.repo, sha: got.sha, ref: got.ref },
  });
}

/** A zip's text files: {path: text}. Stored or deflated, as Blocks and most zip tools make them. */
async function unzip(bytes) {
  const files = {};
  for (const [name, data] of Object.entries(await emkayTerminal.unzipRaw(bytes))) files[name] = new TextDecoder().decode(data);
  // Blocks' zip has the repository in one folder: <name>/…
  const tops = new Set(Object.keys(files).map((f) => f.split("/")[0]));
  if (tops.size === 1 && Object.keys(files).every((f) => f.includes("/"))) {
    const top = [...tops][0] + "/";
    return { name: top.slice(0, -1), files: Object.fromEntries(Object.entries(files).map(([k, v]) => [k.slice(top.length), v])) };
  }
  return { name: "", files };
}

/** Emkay: Open a skill from Emkay Blocks – from the clipboard, or the zip Blocks downloaded. */
async function fromBlocks(context) {
  let skill = await blocksOnClipboard();
  if (!skill) {
    const zip = t("Choose the zip…");
    const pick = await vscode.window.showInformationMessage(
      t("There is no skill from Emkay Blocks on the clipboard. Press Continue in Emkay Code in Blocks again – or choose the zip Blocks downloaded."), zip);
    if (pick !== zip) return;
    const uris = await vscode.window.showOpenDialog({ canSelectMany: false, filters: { zip: ["zip"] }, title: t("Open a skill from Emkay Blocks") });
    if (!uris?.length) return;
    try { skill = await unzip(await vscode.workspace.fs.readFile(uris[0])); } catch { skill = null; }
    if (!skill || !Object.keys(skill.files).some((f) => f.endsWith("__init__.py"))) {
      vscode.window.showWarningMessage(t("That zip has no skill from Emkay Blocks in it."));
      return;
    }
  }
  const ws = vscode.workspace.workspaceFolders?.[0];
  if (!ws && isWeb()) {
    // in vscode.dev it is kept in the browser (#5): no folder to pick
    const paths = Object.keys(skill.files);
    const main = paths.filter((p) => p.endsWith("/__init__.py") && !/(^|\/)tests?\//.test(p)).sort((a, b) => a.length - b.length)[0];
    const mine = paths.find((p) => p.endsWith("/my_blocks.py"));
    const files = Object.fromEntries(Object.entries(skill.files).map(([p, text]) => [p, new TextEncoder().encode(text)]));
    return openNewBrowserSkill(context, skill.name || main?.split("/")[0] || "skill-from-blocks", files, {
      open: [mine, main].filter(Boolean),
      message: t("{0} from Emkay Blocks is here: the same skill, with all its code. Emkay starts next to it now – change something, save, and try it.", skill.name || main?.split("/")[0] || ""),
    });
  }
  if (!ws) {
    // opening a folder starts VS Code's window again: the skill waits here meanwhile
    await context.globalState.update(WAITING, { name: skill.name || "", files: skill.files, at: Date.now() });
    const pick = await vscode.window.showInformationMessage(
      t("Open (or make) an empty folder for the skill first. The skill from Blocks waits, and Emkay Code puts it there when the folder is open."), t("Open folder…"));
    if (pick) await vscode.commands.executeCommand("workbench.action.files.openFolder");
    return;
  }
  await putBlocksSkill(context, ws, skill);
}

/**
 * A lesson's skill (Learn to code, codelearn.js): kept in the browser in vscode.dev with nothing
 * open, else into the open folder (after asking, when its files are there already). Emkay runs it.
 * @returns {Promise<boolean>} whether it was put there
 */
async function putLessonSkill(context, name, files, open, message) {
  const ws = vscode.workspace.workspaceFolders?.[0];
  const slug = name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "lesson";
  if (!ws && isWeb()) {
    await openNewBrowserSkill(context, slug, files, { open, message });
    return true;
  }
  if (!ws) {
    vscode.window.showInformationMessage(t("Open (or make) an empty folder for the lesson first – then start the lesson again."), t("Open folder…"))
      .then((x) => x && vscode.commands.executeCommand("workbench.action.files.openFolder"));
    return false;
  }
  const there = [];
  for (const path of Object.keys(files)) if (await exists(vscode.Uri.joinPath(ws.uri, path))) there.push(path);
  if (there.length) {
    const ok = await vscode.window.showWarningMessage(
      t("{0} files are there already (e.g. {1}). Overwrite them?", there.length, there[0]), { modal: true }, t("Overwrite"));
    if (!ok) return false;
  }
  for (const [path, bytes] of Object.entries(files)) await vscode.workspace.fs.writeFile(vscode.Uri.joinPath(ws.uri, ...path.split("/")), bytes);
  for (const p of open) {
    await vscode.window.showTextDocument(vscode.Uri.joinPath(ws.uri, ...p.split("/")), { preview: false, viewColumn: vscode.ViewColumn.One })
      .then(undefined, () => {});
  }
  await updateContext();
  if (message) vscode.window.showInformationMessage(message);
  await vscode.commands.executeCommand("emkay.run");
  return true;
}

/** The files of a skill from Blocks into the folder; then Emkay runs it next to the code. */
async function putBlocksSkill(context, ws, skill) {
  const files = skill.files;
  const existing = [];
  for (const path of Object.keys(files)) {
    if (await exists(vscode.Uri.joinPath(ws.uri, path))) existing.push(path);
  }
  if (existing.length) {
    const ok = await vscode.window.showWarningMessage(
      t("{0} files are there already (e.g. {1}). Overwrite them?", existing.length, existing[0]), { modal: true }, t("Overwrite"));
    if (!ok) return;
  }
  for (const [path, text] of Object.entries(files)) {
    await vscode.workspace.fs.writeFile(vscode.Uri.joinPath(ws.uri, path), new TextEncoder().encode(text));
  }
  await context.globalState.update(WAITING, undefined);
  const paths = Object.keys(files);
  const main = paths.filter((p) => p.endsWith("/__init__.py") && !/(^|\/)tests?\//.test(p)).sort((a, b) => a.length - b.length)[0];
  const mine = paths.find((p) => p.endsWith("/my_blocks.py"));
  for (const p of [mine, main].filter(Boolean)) {
    await vscode.window.showTextDocument(vscode.Uri.joinPath(ws.uri, p), { preview: false, viewColumn: vscode.ViewColumn.One });
  }
  await updateContext();
  vscode.window.showInformationMessage(t("{0} from Emkay Blocks is here: the same skill, with all its code. Emkay starts next to it now – change something, save, and try it.", skill.name || main?.split("/")[0] || ""));
  await vscode.commands.executeCommand("emkay.run");
}

/**
 * When Emkay Code starts: a skill from Blocks waiting for this folder is put
 * in it (after asking); and in an empty folder – where a skill is about to
 * be made – Emkay Code asks whether you come from Blocks. It reads the
 * clipboard only if you say so, and says nothing in any other window.
 */
async function offerBlocks(context) {
  const ws = vscode.workspace.workspaceFolders?.[0];
  const waiting = context.globalState.get(WAITING);
  if (waiting && Date.now() - (waiting.at || 0) > 60 * 60 * 1000) await context.globalState.update(WAITING, undefined);
  else if (waiting && ws) {
    const here = t("Put it here");
    const pick = await vscode.window.showInformationMessage(
      t("Put the skill from Emkay Blocks ({0}) in this folder?", waiting.name || "skill"), here);
    if (pick === here) await putBlocksSkill(context, ws, waiting);
    return;
  }
  if (!ws) return;
  const entries = await vscode.workspace.fs.readDirectory(ws.uri).catch(() => [["?"]]);
  if (entries.some(([n]) => !n.startsWith("."))) return;   // not an empty folder
  const open = t("Open the skill from Blocks"), make = t("New skill…");
  const pick = await vscode.window.showInformationMessage(t("Coming from Emkay Blocks? Open the skill you made there."), open, make);
  if (pick === open) await fromBlocks(context);
  else if (pick === make) await vscode.commands.executeCommand("emkay.newSkill");
}

/** The welcome page takes the keyboard back a moment after a list closes, away from the next
 * question. Started from there, the side bar gets it instead, so you can type at once. */
async function leaveWelcome() {
  const tab = vscode.window.tabGroups.activeTabGroup?.activeTab;
  if (tab && !tab.input) await vscode.commands.executeCommand("workbench.action.focusSideBar").then(undefined, () => {});
}

async function newSkill(context) {
  await leaveWelcome();
  let ws = vscode.workspace.workspaceFolders?.[0];
  // in vscode.dev with nothing open the skill is kept in the browser (#5);
  // in VS Code on a PC it goes in a folder you choose
  const browser = !ws && isWeb();
  if (!ws && !browser) {
    const pick = await vscode.window.showInformationMessage(
      t("Open (or make) an empty folder for your skill first – then run New skill again."), t("Open folder…"));
    if (pick) await vscode.commands.executeCommand("workbench.action.files.openFolder");
    return;
  }
  const list = await templates();
  const item = (x) => ({ label: `${x.icon || "🧩"} ${inLang(x.name)}`, detail: inLang(x.description), description: x.repo, tpl: x });
  // the templates, then Emkay Blocks' examples (each a repository its CI keeps in step), then your own from Blocks
  const examples = list.filter((x) => x.from === "blocks");
  const picked = await vscode.window.showQuickPick([
    ...list.filter((x) => x.from !== "blocks").map(item),
    ...(examples.length ? [{ label: t("Examples made in Emkay Blocks"), kind: vscode.QuickPickItemKind.Separator }, ...examples.map(item)] : []),
    { label: t("Yours"), kind: vscode.QuickPickItemKind.Separator },
    { label: `🧱 ${t("From Emkay Blocks")}`, detail: t("The skill you made with blocks on blocks.emkay.ai – the same skill, with all its code."), blocks: true },
  ], { title: t("New skill"), placeHolder: t("What kind of skill?"), matchOnDetail: true, ignoreFocusOut: true });
  if (!picked) return;
  if (picked.blocks) return fromBlocks(context);
  const tpl = picked.tpl;
  const name = await vscode.window.showInputBox({
    title: t("New skill"), ignoreFocusOut: true,
    prompt: tpl.kind === "plugin" ? t("What does your plugin do? A few words, e.g. \"quiet hours\"")
      : t("What is your skill about? A few words, e.g. \"coffee facts\""),
    value: tpl.id === "skill" || !tpl.id ? "hello" : tpl.id,
    validateInput: (v) => /^[A-Za-z0-9][A-Za-z0-9 _-]{0,40}$/.test(v.trim()) ? null : t("Letters, numbers, spaces and dashes"),
  });
  if (!name) return;
  const author = await vscode.window.showInputBox({
    title: t("New skill"), ignoreFocusOut: true,
    prompt: t("Your name or GitHub user name (it goes into the skill's id)"),
    value: "",
    validateInput: (v) => /^[A-Za-z0-9-]{1,39}$/.test(v.trim()) ? null : t("Letters, numbers and dashes"),
  });
  if (!author) return;
  let files;
  try {
    files = keepLanguages(await templateFiles(tpl, name.trim(), author.trim()), panel?.lang || vscode.env.language);
  } catch (e) {
    vscode.window.showErrorMessage(e.message);
    return;
  }
  const main = Object.keys(files).filter((p) => p.endsWith("__init__.py") && !/(^|\/)tests?\//.test(p))
    .sort((a, b) => a.split("/").length - b.split("/").length)[0];
  // the intent in the user's language (the one besides en-US that was kept)
  const intents = Object.keys(files).filter((p) => p.endsWith(".intent"));
  const intent = intents.find((p) => !/\/locale\/en-us\//i.test(p)) || intents.find((p) => /\/locale\/en-us\//i.test(p)) || intents[0];
  let message;
  if (tpl.builtIn || tpl.kind === "skill" || tpl.id === "skill") {
    const first = intent ? firstOption(new TextDecoder().decode(files[intent]).split(/\r?\n/).find((l) => l.trim() && !l.startsWith("#")) || "") : "";
    message = t("Your skill is made. Emkay starts next to it now – then type \"{0}\" below Emkay.", first || template.firstSentence(name.trim(), vscode.env.language));
  } else if (tpl.kind === "plugin") {
    message = t("Your plugin is made from {0}. Emkay starts it next to the code now; the template's README says what to try.", inLang(tpl.name));
  } else {
    message = t("Your skill is made from {0}. Emkay starts next to it now; the template's README says what to try.", inLang(tpl.name));
  }
  if (browser) {
    // the window starts again with the new folder; finishBrowserOpen() goes on from there
    return openNewBrowserSkill(context, namesFor(tpl, name.trim(), author.trim()).name, files,
      { open: [main, intent].filter(Boolean), message });
  }
  const existing = [];
  for (const path of Object.keys(files)) {
    if (await exists(vscode.Uri.joinPath(ws.uri, path))) existing.push(path);
  }
  if (existing.length) {
    const ok = await vscode.window.showWarningMessage(
      t("{0} files are there already (e.g. {1}). Overwrite them?", existing.length, existing[0]), { modal: true }, t("Overwrite"));
    if (!ok) return;
  }
  for (const [path, bytes] of Object.entries(files)) {
    await vscode.workspace.fs.writeFile(vscode.Uri.joinPath(ws.uri, path), bytes);
  }
  if (main) await vscode.window.showTextDocument(vscode.Uri.joinPath(ws.uri, main), { preview: false, viewColumn: vscode.ViewColumn.One });
  if (intent) await vscode.window.showTextDocument(vscode.Uri.joinPath(ws.uri, intent), { preview: false, viewColumn: vscode.ViewColumn.One });
  await updateContext();
  vscode.window.showInformationMessage(message);
  await vscode.commands.executeCommand("emkay.run");
}

// ------------------------------------------------------------ add language

/** Emkay's languages, as locale folder names (OVOS' own spelling). */
const EMKAY_LANGS = ["en-US", "da-DK", "de-DE", "nl-NL", "fr-FR", "es-ES", "it-IT", "pt-BR", "pt-PT", "ca-ES", "gl-ES", "eu-ES", "sv-SE", "nb-NO"];

/** A language's name in the language VS Code speaks: "Danish", "dansk" … */
function langName(code) {
  try { return new Intl.DisplayNames([vscode.env.language], { type: "language" }).of(code) || code; } catch { return code; }
}

/** The text files under a folder: {path below it: text}. */
async function textsOf(dir, rel = "", out = {}) {
  for (const [name, type] of await vscode.workspace.fs.readDirectory(dir)) {
    const uri = vscode.Uri.joinPath(dir, name), path = rel ? `${rel}/${name}` : name;
    if (type & vscode.FileType.Directory) await textsOf(uri, path, out);
    else if (type & vscode.FileType.File) out[path] = (await readText(uri)) ?? "";
  }
  return out;
}

/** Put a suggested commit message in VS Code's Source Control box, if it is empty; false where we can't. */
async function suggestCommit(root, message) {
  try {
    const ext = vscode.extensions.getExtension("vscode.git");
    if (!ext) return false;
    const api = (ext.isActive ? ext.exports : await ext.activate()).getAPI(1);
    const repo = api.repositories.find((r) => root.path.startsWith(r.rootUri.path));
    if (!repo) return false;
    if (!repo.inputBox.value) repo.inputBox.value = message;
    return true;
  } catch { return false; }
}

/**
 * Emkay: Add language… (#2): the skill's locale/en-US translated into one of
 * Emkay's languages, in Emkay next to the code – on this device, with the
 * models OVOS' ovos-localize uses, and its rules for {slots} and (a|b)
 * groups – then written to locale/<lang>/, with golden utterances to test
 * it. A machine's draft: the commit message says so (ovos-localize's
 * convention), and someone who speaks the language should read it.
 */
async function addLanguage(context) {
  const skill = await findSkill();
  if (!skill) {
    vscode.window.showWarningMessage(t("There is no skill in this folder yet. Make one?"), t("New skill…"))
      .then((x) => x && vscode.commands.executeCommand("emkay.newSkill"));
    return;
  }
  const locale = vscode.Uri.joinPath(skill.folder, "locale");
  let dirs = [];
  try { dirs = (await vscode.workspace.fs.readDirectory(locale)).filter(([, ty]) => ty & vscode.FileType.Directory).map(([n]) => n); } catch {}
  const en = dirs.find((d) => d.toLowerCase() === "en-us");
  if (!en) {
    vscode.window.showWarningMessage(t("Add language translates the skill's English: it needs a locale/en-US folder."));
    return;
  }
  const have = new Set(dirs.map((d) => d.toLowerCase()));
  const missing = EMKAY_LANGS.filter((l) => !have.has(l.toLowerCase()));
  if (!missing.length) {
    vscode.window.showInformationMessage(t("Your skill speaks all of Emkay's languages already."));
    return;
  }
  const pick = await vscode.window.showQuickPick(missing.map((l) => ({ label: langName(l), description: l, lang: l })), {
    title: t("Add language"),
    placeHolder: t("Which language?"),
  });
  if (!pick) return;
  const lang = pick.lang;
  const files = await textsOf(vscode.Uri.joinPath(locale, en));
  const p = openPanel(context);
  let r;
  try {
    r = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: t("Translating into {0} on this device – the first time, its model is downloaded (100–300 MB)…", pick.label) },
      () => p.op("translate", { lang, files }));
  } catch (e) {
    vscode.window.showErrorMessage(t("The translation did not work: {0}", e.message || String(e)));
    return;
  }
  if (!r?.ok) {
    vscode.window.showErrorMessage(t("The translation did not work: {0}", r?.error || ""));
    return;
  }
  // the folder name in the skill's own spelling (en-US, or en-us)
  const dirName = en === en.toLowerCase() ? lang.toLowerCase() : lang;
  const dest = vscode.Uri.joinPath(locale, dirName);
  for (const [path, text] of Object.entries(r.files)) {
    await vscode.workspace.fs.writeFile(vscode.Uri.joinPath(dest, ...path.split("/")), new TextEncoder().encode(text));
  }
  // golden utterances in the new language, from its intents' first sentences
  const rows = [];
  for (const [path, text] of Object.entries(r.files)) {
    if (!path.endsWith(".intent")) continue;
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
    for (const l of lines.slice(0, 2)) {
      rows.push({ skill_id: skill.skillId, utterance: firstOption(l).toLowerCase(), lang, intent_label: path.split("/").pop() });
    }
  }
  if (rows.length) {
    const gold = vscode.Uri.joinPath(skill.root, "test", "end2end", `golden_utterances_${lang}.jsonl`);
    await vscode.workspace.fs.writeFile(gold, new TextEncoder().encode(rows.map((x) => JSON.stringify(x)).join("\n") + "\n"));
  }
  // the report: who translated, what was left out and why
  out.appendLine("");
  out.appendLine("🌍 " + t("{0}: machine translated on this device with {1} (https://huggingface.co/{2}).", pick.label, r.model, r.repo));
  for (const d of r.dropped) out.appendLine("   ✗ " + t("left out from {0}: \"{1}\" – {2}", d.file, d.line, d.reason));
  for (const c of r.copied) out.appendLine("   = " + t("copied unchanged: {0}", c));
  for (const x of r.problems) out.appendLine(`   ${x.severity === "error" ? "✗" : "⚠"} ${x.file}: ${x.message}`);
  const message = `translate(${lang}): machine translated with linguonnx ${r.model}`;
  const inBox = await suggestCommit(skill.root, message);
  out.appendLine("   " + (inBox ? t("Commit message (in Source Control): {0}", message) : t("Commit message to use: {0}", message)));
  out.show(true);
  const first = Object.keys(r.files).find((f) => f.endsWith(".intent")) || Object.keys(r.files)[0];
  if (first) await vscode.window.showTextDocument(vscode.Uri.joinPath(dest, ...first.split("/")), { preview: false });
  await refreshTests();
  vscode.window.showInformationMessage(
    t("{0} added: {1} files, a machine's draft. Have someone who speaks {0} read it through. {2} lines were left out (see Emkay's log).", pick.label, Object.keys(r.files).length, r.dropped.length),
    t("Show Emkay's log")).then((x) => x && out.show());
}

// ------------------------------------------------ a skill in the browser
// code.emkay.ai (#5): in vscode.dev nobody should have to pick a folder to
// begin. A skill made with no folder open goes in emkay:/<skill>, a file
// system of Emkay Code's own, kept in VS Code's storage for the extension
// (in the browser: its IndexedDB). vscode.dev can't open a folder of an
// extension's own file system as the window's folder, so the window stays
// without one: the skill's files are shown in the Explorer's "Your skill"
// view, and Emkay Code works on that skill. Save on my computer copies it to
// a real folder when you want to keep it.
const SCHEME = "emkay";
const LAST = "emkay.lastBrowserSkill";
const TOLD_BROWSER = "emkay.toldBrowser";

/** @type {vscode.Uri | null} the browser skill being worked on, when no folder is open */
let browserRoot = null;
/** @type {vscode.StatusBarItem} */ let browserStatus;
/** @type {BrowserTree} */ let browserTree;
/** @type {vscode.TreeView} */ let browserView;
/** @type {vscode.StatusBarItem | null} */ let cameButton = null;   // "Open the skill you came with", for a while after the start

/** Where the skill is: the window's folders, else the browser skill being worked on. */
function skillRoots() {
  const folders = (vscode.workspace.workspaceFolders || []).map((ws) => ws.uri);
  return folders.length ? folders : browserRoot ? [browserRoot] : [];
}

/** emkay:/<path> kept under the extension's global storage. */
class BrowserFS {
  constructor(base) {
    this.base = base;
    this.emitter = new vscode.EventEmitter();
    this.onDidChangeFile = this.emitter.event;
  }
  real(uri) { return vscode.Uri.joinPath(this.base, ...uri.path.split("/").filter(Boolean)); }
  async wrap(uri, fn) {
    try { return await fn(); } catch (e) {
      if (e instanceof vscode.FileSystemError) throw e;
      throw vscode.FileSystemError.FileNotFound(uri);
    }
  }
  watch() { return new vscode.Disposable(() => {}); }
  stat(uri) { return this.wrap(uri, () => vscode.workspace.fs.stat(this.real(uri))); }
  readDirectory(uri) { return this.wrap(uri, () => vscode.workspace.fs.readDirectory(this.real(uri))); }
  readFile(uri) { return this.wrap(uri, () => vscode.workspace.fs.readFile(this.real(uri))); }
  async createDirectory(uri) {
    await vscode.workspace.fs.createDirectory(this.real(uri));
    this.emitter.fire([{ type: vscode.FileChangeType.Created, uri }]);
  }
  async writeFile(uri, content, { create, overwrite }) {
    const there = await exists(this.real(uri));
    if (!there && !create) throw vscode.FileSystemError.FileNotFound(uri);
    if (there && create && !overwrite) throw vscode.FileSystemError.FileExists(uri);
    await vscode.workspace.fs.writeFile(this.real(uri), content);
    this.emitter.fire([{ type: there ? vscode.FileChangeType.Changed : vscode.FileChangeType.Created, uri }]);
  }
  async delete(uri, { recursive }) {
    await this.wrap(uri, () => vscode.workspace.fs.delete(this.real(uri), { recursive, useTrash: false }));
    this.emitter.fire([{ type: vscode.FileChangeType.Deleted, uri }]);
  }
  async rename(from, to, { overwrite }) {
    if (!overwrite && await exists(this.real(to))) throw vscode.FileSystemError.FileExists(to);
    await this.wrap(from, () => vscode.workspace.fs.rename(this.real(from), this.real(to), { overwrite }));
    this.emitter.fire([{ type: vscode.FileChangeType.Deleted, uri: from }, { type: vscode.FileChangeType.Created, uri: to }]);
  }
}

/** The Explorer's "Your skill" view: the browser skill's files. */
class BrowserTree {
  constructor() {
    this.emitter = new vscode.EventEmitter();
    this.onDidChangeTreeData = this.emitter.event;
  }
  refresh() { this.emitter.fire(undefined); }
  async getChildren(uri) {
    const dir = uri || browserRoot;
    if (!dir) return [];
    let entries = [];
    try { entries = await vscode.workspace.fs.readDirectory(dir); } catch { return []; }
    const isDir = ([, ty]) => !!(ty & vscode.FileType.Directory);
    entries.sort((a, b) => (isDir(b) - isDir(a)) || a[0].localeCompare(b[0]));
    return entries.map(([name, ty]) => Object.assign(vscode.Uri.joinPath(dir, name), { isDir: !!(ty & vscode.FileType.Directory) }));
  }
  getTreeItem(uri) {
    const item = new vscode.TreeItem(uri, uri.isDir ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None);
    if (!uri.isDir) item.command = { command: "vscode.open", title: "", arguments: [uri] };
    item.contextValue = uri.isDir ? "folder" : "file";
    return item;
  }
}

const isWeb = () => vscode.env.uiKind === vscode.UIKind.Web;

/** The skills kept in the browser: their emkay:/ folders. */
async function browserSkills() {
  try {
    const root = vscode.Uri.from({ scheme: SCHEME, path: "/" });
    return (await vscode.workspace.fs.readDirectory(root))
      .filter(([, ty]) => ty & vscode.FileType.Directory)
      .map(([name]) => vscode.Uri.from({ scheme: SCHEME, path: `/${name}` }));
  } catch { return []; }
}

/** A free emkay:/<name>, <name>-2, … */
async function freeBrowserFolder(name) {
  const taken = new Set((await browserSkills()).map((u) => u.path.slice(1)));
  let n = name, i = 2;
  while (taken.has(n)) n = `${name}-${i++}`;
  return vscode.Uri.from({ scheme: SCHEME, path: `/${n}` });
}

/** Work on a browser skill (or none): the view, the status bar, Emkay Code's commands. */
async function setBrowserRoot(context, uri) {
  browserRoot = uri;
  refreshSkillFiles();
  await context.globalState.update(LAST, uri ? uri.toString() : undefined);
  await vscode.commands.executeCommand("setContext", "emkay.hasBrowserSkill", !!uri);
  browserTree.refresh();
  if (uri) {
    browserView.description = uri.path.slice(1);
    browserStatus.text = "$(warning) " + t("Only in this browser");
    browserStatus.tooltip = t("Your skill is kept in this browser only – clearing the browser's data removes it. Click to save it on your computer or put it on GitHub.");
    browserStatus.backgroundColor = new vscode.ThemeColor("statusBarItem.warningBackground");
    browserStatus.command = "emkay.keepSkill";
    browserStatus.show();
  } else {
    browserStatus.hide();
  }
  const skill = await updateContext();
  if (skill) await refreshTests();
}

/** Open a browser skill: its main files in the editor, the view revealed. */
async function openBrowserFolder(context, uri, open = null) {
  if (vscode.workspace.workspaceFolders?.length) {
    // a window with a folder: an empty window takes the browser skill (it is remembered meanwhile)
    await context.globalState.update(LAST, uri.toString());
    await vscode.commands.executeCommand("workbench.action.closeFolder");
    return;
  }
  // another browser skill's files go: one skill at a time, as with a folder
  const others = vscode.window.tabGroups.all.flatMap((g) => g.tabs)
    .filter((tab) => tab.input?.uri?.scheme === SCHEME && !tab.input.uri.path.startsWith(uri.path + "/"));
  if (others.length) await vscode.window.tabGroups.close(others).then(undefined, () => {});
  await setBrowserRoot(context, uri);
  if (open === null) {   // its __init__.py, unless told which files (or none)
    const skill = await findSkill();
    open = skill ? [vscode.Uri.joinPath(skill.folder, "__init__.py").path.slice(uri.path.length + 1)] : [];
  }
  for (const p of open) {
    await vscode.window.showTextDocument(vscode.Uri.joinPath(uri, ...p.split("/")), { preview: false, viewColumn: vscode.ViewColumn.One })
      .then(undefined, () => {});
  }
  vscode.commands.executeCommand("emkay.browserSkill.focus").then(undefined, () => {});
}

/** A new browser skill from files; its files open and Emkay starts next to them. */
async function openNewBrowserSkill(context, name, files, { open = [], message, origin = null } = {}) {
  const folder = await freeBrowserFolder(name);
  for (const [path, bytes] of Object.entries(files)) {
    await vscode.workspace.fs.writeFile(vscode.Uri.joinPath(folder, ...path.split("/")), bytes);
  }
  await setOrigin(context, folder, origin);   // someone else's skill: Put it on GitHub makes a fork
  await openBrowserFolder(context, folder, open);
  if (message) vscode.window.showInformationMessage(message);
  if (!context.globalState.get(TOLD_BROWSER)) {
    await context.globalState.update(TOLD_BROWSER, true);
    const save = t("Save on my computer"), gh = t("Put it on GitHub");
    vscode.window.showInformationMessage(
      t("Your skill is kept in this browser for now – nothing to set up. To keep it safe, save it on your computer (or put it on GitHub)."), save, gh)
      .then((x) => x && vscode.commands.executeCommand(x === save ? "emkay.saveToComputer" : "emkay.putOnGitHub"));
  }
  await vscode.commands.executeCommand("emkay.run");
}

/** Copy a folder's files to another place, through any file system. */
async function copyTree(from, to) {
  await vscode.workspace.fs.createDirectory(to);
  for (const [name, type] of await vscode.workspace.fs.readDirectory(from)) {
    const a = vscode.Uri.joinPath(from, name), b = vscode.Uri.joinPath(to, name);
    if (type & vscode.FileType.Directory) await copyTree(a, b);
    else if (type & vscode.FileType.File) await vscode.workspace.fs.writeFile(b, await vscode.workspace.fs.readFile(a));
  }
}

/** Emkay: Save the skill on my computer… – from the browser to a real folder. */
async function saveToComputer(context) {
  if (!browserRoot || vscode.workspace.workspaceFolders?.length) {
    vscode.window.showInformationMessage(t("This skill is in a folder of its own already – nothing to save."));
    return;
  }
  const from = browserRoot;
  const name = from.path.split("/").filter(Boolean).pop();
  const picked = await vscode.window.showOpenDialog({
    canSelectFolders: true, canSelectFiles: false, canSelectMany: false,
    // a file: address makes vscode.dev use the browser's own folder picker
    // (the computer's folders) instead of browsing emkay:/ itself
    defaultUri: vscode.Uri.file("/"),
    title: t("Where on your computer should {0} go?", name), openLabel: t("Save here"),
  });
  if (!picked?.length) return;
  // an empty folder takes the skill as it is; otherwise it goes in a folder of its own there
  const chosen = picked[0];
  const inside = await vscode.workspace.fs.readDirectory(chosen).catch(() => []);
  const target = inside.some(([n]) => !n.startsWith(".")) ? vscode.Uri.joinPath(chosen, name) : chosen;
  if (target !== chosen && await exists(target)) {
    vscode.window.showWarningMessage(t("There is a {0} there already. Choose another folder.", name));
    return;
  }
  try {
    await vscode.workspace.saveAll(false);
    await copyTree(from, target);
  } catch (e) {
    vscode.window.showErrorMessage(t("Could not save the skill there: {0}", e.message || String(e)));
    return;
  }
  const where = target.scheme === "file" ? target.fsPath : target.path;
  out.appendLine("💾 " + t("Saved on your computer: {0}", where));
  const open = t("Open it there");
  const pick = await vscode.window.showInformationMessage(
    t("{0} is saved on your computer. Go on working on it there? Then the copy in the browser is removed.", name),
    { modal: true, detail: where }, open);
  if (pick !== open) {
    vscode.window.showInformationMessage(t("Saved. The copy in the browser is kept as well – the one you work on is still the browser's."));
    return;
  }
  // the copy on the computer is the one now: the browser's goes, with its open editors
  const mine = vscode.window.tabGroups.all.flatMap((g) => g.tabs)
    .filter((tab) => tab.input?.uri?.scheme === SCHEME && tab.input.uri.path.startsWith(from.path + "/"));
  const opened = mine.map((tab) => tab.input.uri.path.slice(from.path.length + 1));
  await vscode.tabGroups.close(mine).then(undefined, () => {});
  await setBrowserRoot(context, null);
  await vscode.workspace.fs.delete(from, { recursive: true, useTrash: false }).then(undefined, () => {});
  await vscode.commands.executeCommand("vscode.openFolder", target, { forceReuseWindow: true });
  // an empty window may take the folder without starting again: the same files open from there
  if (vscode.workspace.workspaceFolders?.length) {
    for (const p of opened) {
      await vscode.window.showTextDocument(vscode.Uri.joinPath(target, ...p.split("/")), { preview: false }).then(undefined, () => {});
    }
    await updateContext();
  }
}

/** Emkay: New file in the skill… – a file in the browser skill (or its folder). */
async function newBrowserFile(dir) {
  const base = dir && dir.isDir ? dir : browserRoot;
  if (!base) return;
  const rel = await vscode.window.showInputBox({
    title: t("New file"), prompt: t("The file's name – a path makes folders too, e.g. locale/en-US/goodbye.dialog"),
    validateInput: (v) => /^[^\\:*?"<>|]+$/.test(v.trim()) && !v.includes("..") ? null : t("Letters, numbers, dots, dashes and /"),
  });
  if (!rel) return;
  const uri = vscode.Uri.joinPath(base, ...rel.trim().split("/").filter(Boolean));
  if (!(await exists(uri))) await vscode.workspace.fs.writeFile(uri, new Uint8Array());
  browserTree.refresh();
  await vscode.window.showTextDocument(uri, { preview: false });
}

/** Delete a file or folder in the browser skill (the view's context menu). */
async function deleteBrowserFile(uri) {
  if (!uri || !browserRoot) return;
  const yes = t("Remove");
  const name = uri.path.slice(browserRoot.path.length + 1);
  if (await vscode.window.showWarningMessage(t("Remove {0} from this browser? It can't be brought back.", name), { modal: true }, yes) !== yes) return;
  await vscode.workspace.fs.delete(uri, { recursive: true, useTrash: false });
  browserTree.refresh();
}

/** Emkay: Open a skill kept in this browser… – the list, with a button to remove one. */
async function openBrowserSkill(context) {
  const skills = await browserSkills();
  if (!skills.length) {
    const make = t("New skill…");
    vscode.window.showInformationMessage(t("There are no skills kept in this browser yet."), make)
      .then((x) => x && vscode.commands.executeCommand("emkay.newSkill"));
    return;
  }
  const remove = { iconPath: new vscode.ThemeIcon("trash"), tooltip: t("Remove from this browser") };
  const qp = vscode.window.createQuickPick();
  qp.title = t("Skills kept in this browser");
  const fill = (list) => { qp.items = list.map((uri) => ({ label: `$(browser) ${uri.path.slice(1)}`, uri, buttons: [remove] })); };
  fill(skills);
  qp.onDidTriggerItemButton(async ({ item }) => {
    const name = item.uri.path.slice(1);
    const yes = t("Remove");
    if (await vscode.window.showWarningMessage(t("Remove {0} from this browser? It can't be brought back.", name), { modal: true }, yes) !== yes) return;
    await vscode.workspace.fs.delete(item.uri, { recursive: true, useTrash: false });
    await setOrigin(context, item.uri, null);
    if (browserRoot?.toString() === item.uri.toString()) await setBrowserRoot(context, null);
    const left = await browserSkills();
    if (!left.length) qp.hide(); else fill(left);
  });
  qp.onDidAccept(() => {
    const item = qp.selectedItems[0];
    qp.hide();
    if (item) openBrowserFolder(context, item.uri);
  });
  qp.onDidHide(() => qp.dispose());
  qp.show();
}

/**
 * When Emkay Code starts in vscode.dev with no folder open: carry on with the
 * last browser skill, or the walkthrough and a new one – no folder to pick.
 * @returns {Promise<boolean>} whether it took care of the start
 */
async function startInBrowser(context) {
  if (vscode.workspace.workspaceFolders?.length || !isWeb()) return false;
  // came from the store, See my skill or Blocks? the button is there for a while
  const came = cameButton = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 48);
  came.text = "$(cloud-download) " + t("Open the skill you came with");
  came.tooltip = t("A skill you chose in the Emkay store, See my skill or Emkay Blocks: it is on the clipboard, and opens here.");
  came.command = "emkay.openChosen";
  came.show();
  context.subscriptions.push(came);
  setTimeout(() => came.dispose(), 3 * 60 * 1000);
  const last = context.globalState.get(LAST);
  const lastUri = last && (await browserSkills()).find((u) => u.toString() === last);
  if (lastUri) {
    // the skill you worked on comes back by itself, as a folder would
    await openBrowserFolder(context, lastUri, vscode.window.visibleTextEditors.length ? [] : null);
    return true;
  }
  vscode.commands.executeCommand("workbench.action.openWalkthrough", "emkay-voice.emkay-code#emkay.start", false).then(undefined, () => {});
  const make = t("New skill…"), chosen = t("Open the skill you came with");
  const pick = await vscode.window.showInformationMessage(
    t("Welcome to Emkay Code! Make a skill – it is kept here in the browser, nothing to set up."), make, chosen);
  if (pick === make) await vscode.commands.executeCommand("emkay.newSkill");
  else if (pick === chosen) await vscode.commands.executeCommand("emkay.openChosen");
  return true;
}

// ------------------------------------------------ put it on GitHub (#6)
// A skill kept in the browser goes to GitHub with the user's own GitHub
// sign-in, through GitHub's API – no git, no server of ours. A new skill gets
// a repository of its own; someone else's skill (Open the skill you came
// with) a fork, with the changes on a branch made from the exact commit it
// was fetched at, and – if the user asks – a pull request back; a skill the
// user may push to gets the changes straight on it.
const ORIGINS = "emkay.origins";        // {browser folder: {repo, sha, ref}} – where a skill came from
const TOLD_COMMIT = "emkay.toldCommit";
const COMMIT_MESSAGE = "My skill, made in Emkay Code";

function originOf(context, uri) { return (context.globalState.get(ORIGINS) || {})[uri.toString()] || null; }
async function setOrigin(context, uri, origin) {
  const all = { ...(context.globalState.get(ORIGINS) || {}) };
  if (origin) all[uri.toString()] = origin; else delete all[uri.toString()];
  await context.globalState.update(ORIGINS, all);
}

/** GitHub's REST API with the user's own sign-in. */
function githubApi(session) {
  return async (method, path, body) => {
    const r = await fetch(`https://api.github.com${path}`, {
      method,
      headers: { accept: "application/vnd.github+json", authorization: `Bearer ${session.accessToken}`,
                 "content-type": "application/json", "x-github-api-version": "2022-11-28" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (r.status === 204) return null;
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = new Error((j.errors?.[0]?.message ? `${j.message}: ${j.errors[0].message}` : j.message) || `HTTP ${r.status}`);
      e.status = r.status;
      throw e;
    }
    return j;
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");

/** A folder's files, {path: bytes}. */
async function bytesOf(dir, rel = "", out = {}) {
  for (const [name, type] of await vscode.workspace.fs.readDirectory(dir)) {
    const uri = vscode.Uri.joinPath(dir, name), path = rel ? `${rel}/${name}` : name;
    if (type & vscode.FileType.Directory) await bytesOf(uri, path, out);
    else if (type & vscode.FileType.File) out[path] = await vscode.workspace.fs.readFile(uri);
  }
  return out;
}

/** One commit holding exactly these files, on top of parent (if any); its sha. */
async function commitFiles(api, full, files, parent, progress) {
  const entries = [], queue = Object.entries(files), n = queue.length;
  let done = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const [path, bytes] = queue.shift();
      const blob = await api("POST", `/repos/${full}/git/blobs`, { content: base64(bytes), encoding: "base64" });
      entries.push({ path, mode: "100644", type: "blob", sha: blob.sha });
      progress?.(++done, n);
    }
  }));
  const tree = await api("POST", `/repos/${full}/git/trees`, { tree: entries });
  return (await api("POST", `/repos/${full}/git/commits`, { message: COMMIT_MESSAGE, tree: tree.sha, parents: parent ? [parent] : [] })).sha;
}

/** A branch's head, waiting a little for a repository GitHub is still making. */
async function headOf(api, full, branch) {
  for (let i = 0; ; i++) {
    try { return (await api("GET", `/repos/${full}/git/ref/heads/${encodeURIComponent(branch)}`)).object.sha; }
    catch (e) { if (i >= 20) throw e; await sleep(1500); }
  }
}

/** A new skill: a repository of its own (GitHub's first commit replaced by the skill), with topics. */
async function toNewRepo(api, name, files, kind, progress) {
  const toml = files["pyproject.toml"] ? new TextDecoder().decode(files["pyproject.toml"]) : "";
  const description = ((toml.match(/^description\s*=\s*["'](.*)["']\s*$/m) || [])[1] || "").slice(0, 300);
  const repo = await api("POST", "/user/repos", { name, description, auto_init: true, has_wiki: false });
  const branch = repo.default_branch || "main";
  // the Git Data API needs a repository with a commit: auto_init's README, which ours replaces
  const head = await headOf(api, repo.full_name, branch);
  const sha = await commitFiles(api, repo.full_name, files, head, progress);
  await api("PATCH", `/repos/${repo.full_name}/git/refs/heads/${branch}`, { sha, force: true });
  // Klondike finds skills by their topics; See my skill (emkay-skill) stays the owner's own choice
  await api("PUT", `/repos/${repo.full_name}/topics`, { names: ["openvoiceos", kind === "plugin" ? "ovos-plugin" : "ovos-skill"] }).catch(() => {});
  return { full: repo.full_name, branch, isDefault: true };
}

/** Someone else's skill: a fork, the changes on a branch made from the commit it was fetched at. */
async function toFork(api, origin, upstream, files, progress) {
  const fork = await api("POST", `/repos/${origin.repo}/forks`, { default_branch_only: true });
  const forkHead = await headOf(api, fork.full_name, fork.default_branch);
  let sha;
  // the exact commit the skill was fetched at, so the difference is only what was changed
  try { sha = await commitFiles(api, fork.full_name, files, origin.sha, progress); }
  catch { sha = await commitFiles(api, fork.full_name, files, forkHead, progress); }
  const branch = `emkay-${stamp()}`;
  await api("POST", `/repos/${fork.full_name}/git/refs`, { ref: `refs/heads/${branch}`, sha });
  return { full: fork.full_name, branch, fork: true, upstream: origin.repo, base: upstream.default_branch, owner: upstream.owner.login };
}

/** A skill the user may push to: straight on it – on a branch of its own if it has moved on since. */
async function toOwnRepo(api, origin, upstream, files, progress) {
  const sha = await commitFiles(api, origin.repo, files, origin.sha, progress);
  try {
    await api("PATCH", `/repos/${origin.repo}/git/refs/heads/${upstream.default_branch}`, { sha, force: false });
    return { full: origin.repo, branch: upstream.default_branch, isDefault: true };
  } catch {
    const branch = `emkay-${stamp()}`;
    await api("POST", `/repos/${origin.repo}/git/refs`, { ref: `refs/heads/${branch}`, sha });
    return { full: origin.repo, branch, moved: true };
  }
}

/** The repository's name: the skill's folder name, or another the user picks; null if cancelled. */
async function askRepoName(api, me, wanted) {
  let value = wanted.replace(/[^A-Za-z0-9._-]/g, "-");
  for (;;) {
    const name = await vscode.window.showInputBox({
      title: t("Put it on GitHub"), prompt: t("Name of the repository on GitHub"), value, ignoreFocusOut: true,
      validateInput: (v) => /^[A-Za-z0-9._-]{1,100}$/.test(v.trim()) ? null : t("Letters, numbers, dots, dashes and underscores"),
    });
    if (!name) return null;
    try { await api("GET", `/repos/${me}/${name.trim()}`); }
    catch (e) { if (e.status === 404) return name.trim(); throw e; }
    vscode.window.showWarningMessage(t("You have a repository called {0} already – choose another name.", name.trim()));
    value = `${name.trim()}-2`;
  }
}

/** The user's GitHub sign-in (VS Code's own), after saying why – null if they stop. */
async function githubSignIn() {
  const have = t("I have a GitHub account"), make = t("Make one (free)");
  const pick = await vscode.window.showInformationMessage(t("Put your skill on GitHub?"), {
    modal: true,
    detail: t("GitHub keeps your skill safe, and you can open it anywhere. Send to my Emkay and See my skill take it from there, and the Emkay store finds skills there. An account is free."),
  }, have, make);
  if (!pick) return null;
  if (pick === make) {
    await vscode.env.openExternal(vscode.Uri.parse("https://github.com/signup"));
    const go = t("Done – go on");
    if (await vscode.window.showInformationMessage(t("Make your GitHub account in the new tab – then come back here."), { modal: true }, go) !== go) return null;
  }
  try { return await vscode.authentication.getSession("github", ["public_repo"], { createIfNone: true }); }
  catch { return null; }
}

/** Emkay: Put the skill on GitHub… */
async function putOnGitHub(context) {
  if (!browserRoot || vscode.workspace.workspaceFolders?.length) {
    const ws = vscode.workspace.workspaceFolders?.[0];
    if (ws && await githubOf(ws.uri)) { vscode.window.showInformationMessage(t("This skill is on GitHub already.")); return; }
    return vscode.commands.executeCommand("github.publish");   // a real folder: VS Code's own Publish to GitHub
  }
  const session = await githubSignIn();
  if (!session) return;
  const api = githubApi(session);
  const from = browserRoot, name = from.path.slice(1);
  const origin = originOf(context, from);
  let result;
  try {
    const me = (await api("GET", "/user")).login;
    const upstream = origin ? await api("GET", `/repos/${origin.repo}`).catch(() => null) : null;
    const repoName = upstream ? null : await askRepoName(api, me, name);
    if (!upstream && !repoName) return;
    await vscode.workspace.saveAll(false);
    const files = await bytesOf(from);
    const kind = (await findSkill())?.kind;
    result = await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: t("Putting {0} on GitHub…", name) },
      (p) => {
        const progress = (n, of) => p.report({ message: `${n}/${of}`, increment: 100 / of });
        if (!upstream) return toNewRepo(api, repoName, files, kind, progress);
        if (upstream.permissions?.push) return toOwnRepo(api, origin, upstream, files, progress);
        return toFork(api, origin, upstream, files, progress);
      });
    result.me = me;
  } catch (e) {
    vscode.window.showErrorMessage(t("Could not put the skill on GitHub: {0}", e.message || String(e)));
    return;
  }
  out.appendLine(`🐙 https://github.com/${result.full}/tree/${result.branch}`);
  // it lives on GitHub now: the browser's copy goes, with its open editors
  const mine = vscode.window.tabGroups.all.flatMap((g) => g.tabs)
    .filter((tab) => tab.input?.uri?.scheme === SCHEME && tab.input.uri.path.startsWith(from.path + "/"));
  await vscode.window.tabGroups.close(mine).then(undefined, () => {});
  await setOrigin(context, from, null);
  await setBrowserRoot(context, null);
  await vscode.workspace.fs.delete(from, { recursive: true, useTrash: false }).then(undefined, () => {});
  const url = `https://vscode.dev/github/${result.full}${result.isDefault ? "" : `/tree/${result.branch}`}`;
  if (result.moved) vscode.window.showWarningMessage(t("{0} had changed since you opened the skill, so your changes are on a branch of their own: {1}.", result.full, result.branch));
  if (result.fork) {
    const yes = t("Suggest them");
    const pick = await vscode.window.showInformationMessage(
      t("Your copy is a fork of {0}: it remembers where it came from. Suggest your changes to {1}? They decide whether to take them.", result.upstream, result.owner),
      yes, t("Not now"));
    if (pick === yes) await suggest(api, result.upstream, `${result.me}:${result.branch}`, result.base, result.owner);
  }
  const open = t("Open it from GitHub"), cs = t("Open in Codespaces");
  vscode.window.showInformationMessage(
    t("{0} is on GitHub now: {1}. The copy in this browser is removed – open it from GitHub to go on.", name, result.full), open, cs)
    .then((x) => x && vscode.env.openExternal(vscode.Uri.parse(x === cs ? codespacesUrl(result.full, result.isDefault ? "" : result.branch) : url)));
}

/** A pull request: the user's changes, suggested to the original's owner. */
async function suggest(api, upstream, head, base, owner) {
  const sentence = await vscode.window.showInputBox({
    title: t("Suggest them"), prompt: t("What did you change? One sentence for {0}", owner), ignoreFocusOut: true,
    validateInput: (v) => v.trim().length >= 3 ? null : t("What did you change? One sentence for {0}", owner),
  });
  if (!sentence) return;
  try {
    const pr = await api("POST", `/repos/${upstream}/pulls`, {
      title: sentence.trim(), head, base, maintainer_can_modify: true,
      body: `${sentence.trim()}\n\nMade with Emkay Code – https://dev.emkay.ai/code`,
    });
    const open = t("Open it");
    vscode.window.showInformationMessage(t("Your suggestion is sent to {0}: pull request #{1}.", owner, pr.number), open)
      .then((x) => x && vscode.env.openExternal(vscode.Uri.parse(pr.html_url)));
  } catch (e) {
    if (e.status === 422 && /no commits/i.test(e.message)) vscode.window.showInformationMessage(t("There is nothing to suggest yet – the skill is the same as the original."));
    else vscode.window.showErrorMessage(t("Could not send the suggestion: {0}", e.message || String(e)));
  }
}

/** The branch a vscode.dev/github workspace is on, if its address says so. */
function branchOf(root) {
  const extra = root.authority.split("+")[1];
  if (!extra) return "";
  for (const decode of [(s) => decodeURIComponent(s.replace(/[0-9a-f]{2}/gi, "%$&")), (s) => atob(s)]) {
    try { const j = JSON.parse(decode(extra)); if (j?.ref?.id) return j.ref.id; } catch {}
  }
  return "";
}

/** Emkay: Suggest my changes to the original… – from a fork open from GitHub. */
async function suggestChanges() {
  const ws = vscode.workspace.workspaceFolders?.[0];
  const gh = ws && await githubOf(ws.uri);
  if (!gh) { vscode.window.showInformationMessage(t("Open a skill from GitHub first – the fork you put there.")); return; }
  let session;
  try { session = await vscode.authentication.getSession("github", ["public_repo"], { createIfNone: true }); } catch { return; }
  const api = githubApi(session);
  try {
    const repo = await api("GET", `/repos/${gh.owner}/${gh.repo}`);
    if (!repo.fork || !repo.parent) { vscode.window.showInformationMessage(t("This is not a fork of someone else's skill – there is nothing to suggest to.")); return; }
    const waiting = await unpushed(ws.uri);
    if (waiting) {
      vscode.window.showWarningMessage(t("Your skill is on GitHub. Your changes get there when you commit them: Source Control (Ctrl+Shift+G) → ✓ Commit."));
      return;
    }
    const branch = gh.ref || branchOf(ws.uri) || repo.default_branch;
    await suggest(api, repo.parent.full_name, `${repo.owner.login}:${branch}`, repo.parent.default_branch, repo.parent.owner.login);
  } catch (e) {
    vscode.window.showErrorMessage(t("Could not send the suggestion: {0}", e.message || String(e)));
  }
}

/** The status bar's "Only in this browser": save it on the computer, or put it on GitHub. */
async function keepSkill() {
  const save = t("Save on my computer"), gh = t("Put it on GitHub");
  const pick = await vscode.window.showInformationMessage(t("Keep your skill safe:"), save, gh);
  if (pick === save) await vscode.commands.executeCommand("emkay.saveToComputer");
  else if (pick === gh) await vscode.commands.executeCommand("emkay.putOnGitHub");
}

// ------------------------------------------- the full setup (#11)
//
// The browser is the easy way in; Pylance, the tests and debugging need
// Python with the skill's packages: a codespace (the template's
// .devcontainer), the same container on a PC, or a .venv on a PC.

/** A new codespace for a repository (and branch), with its .devcontainer. */
function codespacesUrl(full, branch) {
  return `https://codespaces.new/${full}${branch ? `?ref=${encodeURIComponent(branch)}` : ""}`;
}

/** Emkay: Open the skill in Codespaces */
async function openInCodespaces(context) {
  const ws = vscode.workspace.workspaceFolders?.[0];
  const gh = ws && await githubOf(ws.uri);
  if (!gh) {
    const put = t("Put it on GitHub");
    if (await vscode.window.showInformationMessage(t("A codespace is made from a repository on GitHub – put the skill there first."), put) === put) {
      await vscode.commands.executeCommand("emkay.putOnGitHub");
    }
    return;
  }
  await vscode.env.openExternal(vscode.Uri.parse(codespacesUrl(`${gh.owner}/${gh.repo}`, gh.ref)));
}

const ASKED_PYTHON = "emkay.askedPython";

/** On a PC without Python for the skill: offer a .venv, or the template's dev container. */
async function offerPython(context, skill, { asked = false } = {}) {
  if (isWeb() || vscode.env.remoteName || !skill || skill.root.scheme !== "file") {
    if (asked) vscode.window.showInformationMessage(t("Here Python is set up already, or can't be: this is for a skill in a folder on your PC."));
    return;
  }
  // without the Python extension, a .venv helps nothing in the editor
  if (!asked && (context.workspaceState.get(ASKED_PYTHON) || !vscode.extensions.getExtension("ms-python.python"))) return;
  for (const name of [".venv", "venv"]) if (await exists(vscode.Uri.joinPath(skill.root, name))) { if (asked) await useVenv(skill.root, name); return; }
  await context.workspaceState.update(ASKED_PYTHON, true);
  const venv = t("Make a .venv"), container = t("Reopen in Container");
  const canContainer = vscode.extensions.getExtension("ms-vscode-remote.remote-containers")
    && await exists(vscode.Uri.joinPath(skill.root, ".devcontainer", "devcontainer.json"));
  const pick = await vscode.window.showInformationMessage(
    t("Go to definition, completion and the tests need Python with the skill's packages (ovos-workshop …). Make a .venv in the skill's folder?"),
    ...(canContainer ? [venv, container] : [venv]));
  if (pick === container) await vscode.commands.executeCommand("remote-containers.reopenInContainer");
  else if (pick === venv) await makeVenv(skill.root);
}

/** python -m venv .venv, the skill installed in it (editable, with its tests' packages), and chosen as the interpreter. */
async function makeVenv(root) {
  const win = process.platform === "win32";
  const python = win ? "py -3" : "python3";
  const pip = win ? ".venv\\Scripts\\python -m pip" : ".venv/bin/python -m pip";
  const hasTest = /\[project\.optional-dependencies\][\s\S]*?^test\s*=/m.test((await readText(vscode.Uri.joinPath(root, "pyproject.toml"))) || "");
  const term = vscode.window.createTerminal({ name: "Emkay: Python", cwd: root });
  term.show();
  term.sendText(`${python} -m venv .venv && ${pip} install --upgrade pip && ${pip} install -e "${hasTest ? ".[test]" : "."}"`);
  await useVenv(root, ".venv");
  vscode.window.showInformationMessage(t("The .venv is being made in the terminal (a minute or two). VS Code uses it for this skill from now on."));
}

async function useVenv(root, name) {
  const win = process.platform === "win32";
  const path = win ? `\${workspaceFolder}\\${name}\\Scripts\\python.exe` : `\${workspaceFolder}/${name}/bin/python`;
  await vscode.workspace.getConfiguration("python", root).update("defaultInterpreterPath", path, vscode.ConfigurationTarget.Workspace);
}

// ----------------------------------------------------------- status, setup

function setStatus(text) {
  if (!status) return;
  if (text) status.text = text;
  else if (!panel) status.text = "$(play) Emkay";
  else if (!panel.ready) status.text = "$(sync~spin) " + t("Emkay: starting…");
  else status.text = lastRun?.ok ? `$(check) Emkay: ${lastRun.skillId}` : "$(play) Emkay";
  status.tooltip = t("Run the skill in Emkay (Ctrl+Alt+E)");
  status.command = "emkay.run";
  status.show();
}

async function updateContext() {
  const skill = await findSkill();
  await vscode.commands.executeCommand("setContext", "emkay.isSkill", !!skill);
  return skill;
}

// ------------------------------------------------------------ Emkay Blocks' blocks
// Emkay Blocks' function blocks (blocks.emkay.ai/library.json) are small
// Python functions with a name and inputs in every language – the same as a
// block someone makes in Blocks. Insert a block… puts one into the skill's
// my_blocks.py, where a skill made in Blocks has its own, and its packages
// into pyproject.toml; my_blocks.<name>(self, …) calls it.
const BLOCKS_LIBRARY = "https://blocks.emkay.ai/library.json";

/** A text in VS Code's language from {"da-dk": …, "en-us": …}. */
function inOurLanguage(texts) {
  const lang = (vscode.env.language || "en").toLowerCase();
  const keys = Object.keys(texts || {});
  const key = keys.find((k) => k === lang) || keys.find((k) => k.startsWith(`${lang}-`)) ||
    keys.find((k) => k.split("-")[0] === lang.split("-")[0]) || "en-us";
  return (texts || {})[key] || (texts || {})["en-us"] || "";
}

async function insertBlock() {
  const skill = await findSkill();
  if (!skill) {
    vscode.window.showWarningMessage(t("Open a skill first – Insert a block puts it into the skill's my_blocks.py."));
    return;
  }
  let lib;
  try {
    const r = await fetch(BLOCKS_LIBRARY, { cache: "no-cache" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    lib = await r.json();
  } catch (e) {
    vscode.window.showErrorMessage(t("Couldn't fetch Emkay Blocks' blocks: {0}", e.message || String(e)));
    return;
  }
  const picked = await vscode.window.showQuickPick(lib.blocks.map((b) => ({
    label: `$(symbol-function) ${inOurLanguage(b.name)}`,
    description: `${b.id}(${["skill", ...b.inputs.map((i) => i.key)].join(", ")})`,
    detail: inOurLanguage(b.description), block: b,
  })), { title: t("Insert a block from Emkay Blocks"), placeHolder: t("Each block is a small Python function – search by what it does"),
         matchOnDescription: true, matchOnDetail: true });
  if (!picked) return;
  const b = picked.block;

  // the function, as Blocks writes it: (skill, inputs…), what it does as its docstring
  const doc = (inOurLanguage(b.description) || b.doc || "").replace(/"""/g, "'''");
  const body = b.code.split("\n").map((l) => (l ? `    ${l}` : "")).join("\n");
  const fn = `def ${b.id}(${["skill", ...b.inputs.map((i) => i.key)].join(", ")}):\n    """${doc}"""\n${body}\n`;
  const file = vscode.Uri.joinPath(skill.folder, "my_blocks.py");
  let text = await readText(file);
  if (text && new RegExp(`^def\\s+${b.id}\\s*\\(`, "m").test(text)) {
    vscode.window.showInformationMessage(t("{0} is already in my_blocks.py.", b.id));
  } else {
    text = text ? `${text.replace(/\s*$/, "")}\n\n\n${fn}`
      : `"""The skill's own blocks: small functions, as Emkay Blocks makes them.\n\nEach gets the skill first (skill.speak(...), skill.settings, skill.gui), then\nits inputs; one that gives a value returns it."""\n\n\n${fn}`;
    await vscode.workspace.fs.writeFile(file, new TextEncoder().encode(text));
  }
  // its packages into pyproject.toml's dependencies
  const pp = vscode.Uri.joinPath(skill.root, "pyproject.toml");
  const toml = await readText(pp);
  const need = (b.packages || []).filter((p) => !skill.requirements.some((r) => r.split(/[<>=!~ \[]/)[0].toLowerCase() === p.toLowerCase()));
  if (toml && need.length) {
    const next = toml.replace(/^(dependencies\s*=\s*\[)([\s\S]*?)(\])/m, (m, a, list, z) =>
      `${a}${list.replace(/\s*$/, "")}${list.trim() && !list.trim().endsWith(",") ? "," : ""}\n${need.map((p) => `    "${p}",`).join("\n")}\n${z}`);
    if (next !== toml) await vscode.workspace.fs.writeFile(pp, new TextEncoder().encode(next));
  }
  const doc2 = await vscode.workspace.openTextDocument(file);
  const line = doc2.getText().split("\n").findIndex((l) => l.startsWith(`def ${b.id}(`));
  await vscode.window.showTextDocument(doc2, { selection: new vscode.Range(Math.max(line, 0), 0, Math.max(line, 0), 0) });
  const call = `my_blocks.${b.id}(${["self", ...b.inputs.map((i) => i.key)].join(", ")})`;
  const copy = t("Copy the call");
  const answer = await vscode.window.showInformationMessage(
    t("{0} is in my_blocks.py. Call it as {1} – with “from . import my_blocks” at the top of __init__.py.", inOurLanguage(b.name), call), copy);
  if (answer === copy) await vscode.env.clipboard.writeText(call);
}

// Every block as a snippet (emkay-voice/blocks#40): blocks.emkay.ai/snippets.json is
// each block as the Python it writes, made from the blocks themselves. Type
// "emkay-" in a skill's Python and pick one; the functions it calls and what it
// needs imported come along at the top of the file, where they aren't yet.
const BLOCKS_SNIPPETS = "https://blocks.emkay.ai/snippets.json";
let blockSnippets = null;   // the last snippets.json, or a promise of it

function loadBlockSnippets(context) {
  if (!blockSnippets) {
    blockSnippets = fetch(BLOCKS_SNIPPETS, { cache: "no-cache" })
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => { context.globalState.update("emkay.blockSnippets", d); return d; })
      .catch((e) => {
        out?.appendLine(`Emkay Blocks' snippets: ${e.message || e}`);
        blockSnippets = null;   // try again next time
        return context.globalState.get("emkay.blockSnippets") || { snippets: [] };
      });
  }
  return blockSnippets;
}

/** Lines to put in at the top of `doc` for a snippet: its imports and functions that aren't there yet. */
function snippetEdits(doc, s) {
  const text = doc.getText();
  const lines = text.split("\n");
  const edits = [];
  const imports = (s.imports || []).filter((l) => !lines.some((x) => x.trim() === l.trim()));
  if (imports.length) {
    let at = 0;
    for (let i = 0; i < lines.length; i++) if (/^(from|import) /.test(lines[i])) at = i + 1;
    edits.push(vscode.TextEdit.insert(new vscode.Position(at, 0), imports.join("\n") + "\n"));
  }
  const helper = s.helper || [];
  const fns = [];
  let cur = null;
  for (const l of helper) {
    const m = l.match(/^def (\w+)\(/);
    if (m) { cur = { name: m[1], lines: [] }; fns.push(cur); }
    if (cur) cur.lines.push(l);
  }
  const missing = fns.filter((f) => !new RegExp(`^def ${f.name}\\s*\\(`, "m").test(text));
  if (missing.length) {
    const cls = lines.findIndex((l) => /^class \w+/.test(l));
    const at = cls >= 0 ? cls : lines.length;
    const block = missing.map((f) => f.lines.join("\n").replace(/\s+$/, "")).join("\n\n\n");
    edits.push(vscode.TextEdit.insert(new vscode.Position(at, 0), `${block}\n\n\n`));
  }
  return edits;
}

class BlockSnippets {
  constructor(context) { this.context = context; }
  async provideCompletionItems(doc, pos) {
    const word = doc.getText(doc.getWordRangeAtPosition(pos, /[\w-]+/) || new vscode.Range(pos, pos));
    if (!/^e(m(k(a(y(-[\w-]*)?)?)?)?)?$/.test(word)) return [];
    const range = doc.getWordRangeAtPosition(pos, /[\w-]+/);
    const lib = await loadBlockSnippets(this.context);
    return (lib.snippets || []).map((s) => {
      const name = inOurLanguage(s.name);
      const item = new vscode.CompletionItem({ label: s.prefix, description: name }, vscode.CompletionItemKind.Snippet);
      item.insertText = new vscode.SnippetString().appendText(s.body.join("\n")).appendTabstop(0);
      item.filterText = s.prefix;
      item.detail = `Emkay Blocks – ${name}`;
      const extra = [...(s.imports || []), ...(s.helper || [])].join("\n");
      item.documentation = new vscode.MarkdownString().appendText(inOurLanguage(s.description) || "")
        .appendCodeblock(s.body.join("\n") + (extra ? `\n\n# ${t("and at the top of the file:")}\n${extra}` : ""), "python");
      item.additionalTextEdits = snippetEdits(doc, s);
      if (range) item.range = range;
      return item;
    });
  }
}

// The house's names (emkay-voice/blocks#51): when Emkay talks to an Emkay
// Home, a string on a line about the home ("_home_set(self, \"…", ovos.home.find
// …) offers its rooms, devices and scenes – what the house calls them.
let houseNames = { at: 0, names: null };
async function houseNamesNow() {
  if (!house.connected() && (!panel || !panel.ready)) return null;
  if (Date.now() - houseNames.at > 60000) {
    let names = null;
    // Emkay Code connected to a house asks it; else the panel's Emkay, if it is paired with one
    try { names = house.connected() ? await house.names() : await panel.op("home"); } catch { names = null; }
    houseNames = { at: Date.now(), names };
  }
  return houseNames.names;
}

// ---------------------------------------------------- Emkay Home (emkayhouse.js)

/** The panel's Emkay asks the house's home through us while we are connected (web/dev.js house ops). */
let houseEventsOff = null;
function houseToPanel() {
  if (!panel || !panel.ready || !house.connected()) return;
  panel.op("house", { on: true }).then(() => out.appendLine("🏠 " + t("The home is your Emkay Home's ({0}) while you try the skill.", house.info().name)),
    () => {});
  if (!houseEventsOff) {
    houseEventsOff = house.onEvent((ev) => {
      if (panel && panel.ready && ev && ev.type) panel.op("house_event", { type: ev.type, data: ev.data || {} }).catch(() => {});
    });
  }
}

/** One of the home's questions from the panel's Emkay: to the house, its answer back. */
async function askHouse({ id, type, data }) {
  if (!id || !panel) return;
  const answer = house.connected() ? await house.ask(type, data || {}) : { ok: false, error: "house_unreachable" };
  if (answer && answer.ok === false) out.appendLine(`🏠 ${type}: ${answer.error}`);
  panel.op("house_answer", { id, data: answer }).catch(() => {});
}

function setHouseStatus() {
  if (!houseStatus) return;
  houseNames = { at: 0, names: null };
  if (house.connected()) {
    houseStatus.text = `$(home) ${house.info().name}`;
    houseStatus.tooltip = t("Emkay Code is connected to your Emkay Home ({0}). Click for more.", house.info().name);
  } else {
    houseStatus.text = "$(home)";
    houseStatus.tooltip = t("Connect to your Emkay Home…");
  }
  houseStatus.command = "emkay.house";
  houseStatus.show();
}

/** The house in the status bar: what you can do with it. */
async function houseMenu() {
  if (!house.connected()) return house.connect();
  const send = t("Send the skill to the house"), page = t("Open the house's page"), again = t("Connect to another Emkay Home…"),
    off = t("Disconnect");
  const pick = await vscode.window.showQuickPick([send, page, again, off], { title: `Emkay Home – ${house.info().name}` });
  if (pick === send) return sendToHouse();
  if (pick === page) return vscode.env.openExternal(vscode.Uri.parse(house.info().url));
  if (pick === again) return house.connect();
  if (pick === off) return house.disconnect();
}

/** Every file of the skill's repository a house needs to install it: text as text, the rest as {b64}. */
async function repoFiles(root) {
  const files = {};
  let total = 0;
  const skip = new Set(["node_modules", "venv", ".venv", "build", "dist", "__pycache__", "tests", "test", "docs"]);
  const dec = new TextDecoder("utf-8", { fatal: true });
  async function walk(dir, rel) {
    for (const [name, type] of await vscode.workspace.fs.readDirectory(dir)) {
      if (name.startsWith(".") || name.endsWith(".egg-info") || (type & vscode.FileType.Directory && skip.has(name))) continue;
      const uri = vscode.Uri.joinPath(dir, name);
      const path = rel ? `${rel}/${name}` : name;
      if (type & vscode.FileType.Directory) await walk(uri, path);
      else if (type & vscode.FileType.File) {
        const bytes = await vscode.workspace.fs.readFile(uri);
        total += bytes.length;
        if (total > 8e6) throw new Error(t("The skill is over 8 MB – too big for the house; leave big files out of it."));
        try { files[path] = dec.decode(bytes); } catch { files[path] = { b64: base64(bytes) }; }
      }
    }
  }
  await walk(root, "");
  return files;
}

/** Emkay: Send the skill to the house – it is installed in the house's OpenVoiceOS. */
async function sendToHouse() {
  if (!house.connected()) {
    const go = t("Connect to your Emkay Home…");
    if (await vscode.window.showInformationMessage(t("Connect to your Emkay Home first."), go) === go) await house.connect();
    return;
  }
  const skill = await findSkill();
  if (!skill) return void vscode.window.showWarningMessage(t("There is no skill in this folder yet."));
  const pyproject = (await readText(vscode.Uri.joinPath(skill.root, "pyproject.toml"))) || "";
  const named = (pyproject.match(/^name\s*=\s*["']([^"']+)["']/m) || [])[1] || skill.root.path.split("/").pop();
  const name = named.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^[^a-z0-9]+/, "").slice(0, 80) || "skill";
  const yes = t("Send");
  const pick = await vscode.window.showInformationMessage(
    t("Send {0} to {1}? The house installs it in its OpenVoiceOS, which starts again for it (a minute or two).", name, house.info().name),
    { modal: true }, yes);
  if (pick !== yes) return;
  try {
    await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: t("Sending {0} to the house…", name) }, async () => {
      const files = await repoFiles(skill.root);
      const got = await house.sendSkill(name, files);
      out.appendLine(`🏠 ${t("Sent to the house")}: ${name}${got && got.skill_id ? ` (${got.skill_id})` : ""}`);
    });
    vscode.window.showInformationMessage(t("{0} is in the house – it's ready when the house's OpenVoiceOS has started again.", name));
  } catch (e) {
    vscode.window.showErrorMessage(t("The house didn't take it: {0}", e.message || String(e)));
  }
}

class HouseNames {
  async provideCompletionItems(doc, pos) {
    const line = doc.lineAt(pos.line).text, before = line.slice(0, pos.character);
    if (!/home/i.test(line)) return [];
    const open = before.match(/(["'])([^"']*)$/);
    if (!open) return [];
    const house = await houseNamesNow();
    if (!house) return [];
    const range = new vscode.Range(pos.line, pos.character - open[2].length, pos.line, pos.character);
    const item = (name, kind, detail, sort) => {
      const i = new vscode.CompletionItem({ label: name, description: detail }, kind);
      i.range = range;
      i.sortText = `${sort}${name.toLowerCase()}`;
      i.detail = `Emkay Home – ${detail}`;
      return i;
    };
    return [
      ...(house.rooms || []).map((r) => item(r, vscode.CompletionItemKind.Folder, t("room"), 0)),
      ...(house.devices || []).map((d) => item(d.name, vscode.CompletionItemKind.Value,
        d.room ? t("{0} in {1}", d.kind, d.room) : d.kind, 1)),
      ...(house.scenes || []).map((n) => item(n, vscode.CompletionItemKind.Event, t("scene"), 2)),
    ];
  }
}

function activate(context) {
  // first of all: emkay:/ must be there before VS Code opens a browser skill's files
  const store = vscode.Uri.joinPath(context.globalStorageUri, "skills");
  const browserFS = new BrowserFS(store);
  context.subscriptions.push(vscode.workspace.registerFileSystemProvider(SCHEME, browserFS, { isCaseSensitive: true }));
  browserStatus = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 49);
  browserTree = new BrowserTree();
  browserView = vscode.window.createTreeView("emkay.browserSkill", { treeDataProvider: browserTree, showCollapseAll: true });
  refreshSkillFiles = skillFiles.register(context, findSkill);
  // on a PC with Pylance, Pylance knows the packages already
  if (isWeb() || !vscode.extensions.getExtension("ms-python.vscode-pylance")) {
    warmCodeHelp = codeHelp.register(context, { findSkill, ask: (op, args) => (panel && panel.ready ? panel.op(op, args) : null) });
  }
  context.subscriptions.push(browserStatus, browserView, browserFS.onDidChangeFile(() => { browserTree.refresh(); refreshSkillFiles(); }));
  out = vscode.window.createOutputChannel("Emkay");
  busOut = vscode.window.createOutputChannel("Emkay bus");
  status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 50);
  tests = vscode.tests.createTestController("emkay", "Emkay");
  tests.createRunProfile(t("Run in Emkay"), vscode.TestRunProfileKind.Run, (req, tok) => runTests(req, tok, context), true);
  tests.refreshHandler = () => refreshTests();
  context.subscriptions.push(out, busOut, status, tests);

  const reg = (id, fn) => context.subscriptions.push(vscode.commands.registerCommand(id, fn));
  reg("emkay.open", () => openPanel(context));
  reg("emkay.run", () => run(context));
  reg("emkay.newSkill", () => newSkill(context));
  reg("emkay.fromBlocks", () => fromBlocks(context));
  reg("emkay.openChosen", () => openChosen(context));
  reg("emkay.stop", () => stop());
  // the profile the dev Emkay runs (emkay-voice/code#35)
  profileStatus = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 49.5);
  context.subscriptions.push(profileStatus);
  reg("emkay.chooseProfile", () => chooseProfile(context));
  loadProfile(context).catch(() => {});
  reg("emkay.showLog", () => out.show());
  reg("emkay.send", () => sendToEmkay(context));
  reg("emkay.installOnMy", () => installOnMyEmkays());
  // Emkay Home: connect, the house in the status bar, Send the skill to the house
  houseStatus = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 48);
  context.subscriptions.push(houseStatus, house.onDidChange(() => { setHouseStatus(); houseToPanel(); }));
  house.init(context).then(setHouseStatus, () => {});
  reg("emkay.connectHouse", () => house.connect());
  reg("emkay.disconnectHouse", () => house.disconnect());
  reg("emkay.sendToHouse", () => sendToHouse());
  reg("emkay.house", () => houseMenu());
  reg("emkay.showInGallery", () => showInGallery());
  reg("emkay.addLanguage", () => addLanguage(context));
  reg("emkay.insertBlock", () => insertBlock());
  // Learn to code (#22): Emkay Blocks' lessons, solved in Python, checked by Emkay
  learnHooks = codeLearn.register(context, {
    run: async () => { lastRun = null; await run(context, { quiet: true }); return lastRun; },
    panel: () => panel,
    putSkill: (name, files, open, message) => putLessonSkill(context, name, files, open, message),
    skillRoot: () => skillRoots()[0] || null,
  });
  // every block as a snippet: "emkay-…" in a skill's Python (emkay-voice/blocks#40)
  context.subscriptions.push(vscode.languages.registerCompletionItemProvider({ language: "python" }, new BlockSnippets(context), "-"));
  context.subscriptions.push(vscode.languages.registerCompletionItemProvider({ language: "python" }, new HouseNames(), "\"", "'"));
  // the face's expressions and parts, and a page's blocks (#38)
  faceHelp.register(context);
  facePacks.register(context, {
    findSkill,
    roots: skillRoots,
    python: async (code) => { const p = openPanel(context); await p.whenReady(); return p.op("python", { code }); },
  });
  reg("emkay.saveToComputer", () => saveToComputer(context));
  reg("emkay.openBrowserSkill", () => openBrowserSkill(context));
  reg("emkay.browserNewFile", (dir) => newBrowserFile(dir));
  reg("emkay.browserDelete", (uri) => deleteBrowserFile(uri));
  reg("emkay.putOnGitHub", () => putOnGitHub(context));
  reg("emkay.suggestChanges", () => suggestChanges());
  reg("emkay.keepSkill", () => keepSkill());
  reg("emkay.openInCodespaces", () => openInCodespaces(context));
  debugAdapter.register(context, {
    findSkill,
    run: () => run(context, { quiet: true }),
    op: async (op, args) => { if (!panel) await run(context, { quiet: true }); return panel.op(op, args); },
    onEvent: (fn) => { debugListeners.add(fn); return () => debugListeners.delete(fn); },
    out: (text) => { out.appendLine(text); out.show(true); },
  });
  // Emkay Terminal as a VS Code terminal (code#25)
  emkayTerminal.register(context, {
    panel: async () => { const p = openPanel(context); await p.whenReady(); return p; },
    listen: (fn) => { termListeners.add(fn); return () => termListeners.delete(fn); },
    t,
  });
  // Emkay's files: its skills, settings, data and Python, beside the workspace (code#29)
  emkayFiles.register(context, { panel: async () => { const p = openPanel(context); await p.whenReady(); return p; }, t });
  reg("emkay.setupPython", async () => offerPython(context, await findSkill(), { asked: true }));
  // Help (emkay-voice/dev#3): dev.emkay.ai's help, in VS Code's language
  reg("emkay.help", () => vscode.env.openExternal(vscode.Uri.parse(
    `https://dev.emkay.ai/?lang=${encodeURIComponent(vscode.env.language)}#help`)));
  reg("emkay.say", async (text) => {
    if (typeof text !== "string") {
      text = await vscode.window.showInputBox({ title: t("Say to Emkay"), prompt: t("Type what you would say") });
    }
    if (text) {
      if (!panel) await run(context, { quiet: true });
      await say(text);
    }
  });
  reg("emkay.test", async () => {
    await refreshTests();
    vscode.commands.executeCommand("workbench.view.testing.focus");
    out.show(true);
    const req = new vscode.TestRunRequest();
    const cts = new vscode.CancellationTokenSource();
    await runTests(req, cts.token, context);
  });

  // save -> run again (debounced: "save all" saves many files at once)
  let timer = null;
  context.subscriptions.push(vscode.workspace.onDidSaveTextDocument(async (doc) => {
    if (!panel || !vscode.workspace.getConfiguration("emkay").get("reloadOnSave")) return;
    const skill = await findSkill();
    if (!skill) return;
    const inSkill = doc.uri.path.startsWith(skill.folder.path + "/") || /golden_utterances_.*\.jsonl$/.test(doc.uri.path)
      || /(pyproject\.toml|requirements\.txt)$/.test(doc.uri.path);
    if (!inSkill) return;
    clearTimeout(timer);
    timer = setTimeout(() => run(context, { quiet: true }), 400);
  }));
  context.subscriptions.push(vscode.workspace.onDidChangeWorkspaceFolders(() => updateContext()));
  updateContext().then((skill) => {
    setStatus();
    if (skill) refreshTests();
    offerPython(context, skill).catch(() => {});
  });
  const ws0 = vscode.workspace.workspaceFolders?.[0];
  if (isWeb() && ws0?.uri.scheme === "vscode-vfs" && !context.globalState.get(TOLD_COMMIT)) {
    context.globalState.update(TOLD_COMMIT, true);
    vscode.window.showInformationMessage(t("Your skill is on GitHub. Your changes get there when you commit them: Source Control (Ctrl+Shift+G) → ✓ Commit."));
  }
  vscode.workspace.fs.createDirectory(store).then(undefined, () => {})
    .then(() => startInBrowser(context))
    .then((handled) => handled || offerBlocks(context))
    .catch((e) => out.appendLine(`Emkay Code: ${e.message || e}`));
}

function deactivate() {}

module.exports = { activate, deactivate };
