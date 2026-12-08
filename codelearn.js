// The Code Teacher in Emkay Code (emkay-voice/code#22): "let's do the same in code".
//
// The lessons of Emkay Blocks' Learn to code, solved in Python. The lessons,
// their texts and each lesson's start and model solution as a skill come from
// Blocks (blocks.emkay.ai/learn/: index.json, lessons/*.json, texts.json,
// skills.json – made by its CI from the same lessons). A lesson starts as a
// skill in the editor; Check my solution puts it in Emkay and runs the
// lesson's tests with the same runner as Blocks (vendor/learn-runner.js, a
// copy of emkay-voice/blocks learn/runner.js): Emkay says the lesson's
// sentences to the skill and listens. The checks of the blocks themselves
// don't apply here, and a lesson's code_ texts say it in Python terms.
//
// The lesson is a view in the Explorer: the problem, the tests (○ ✓ ✗), what
// Emkay found, the hint ladder – whose last rung, Show me how, opens the model
// solution beside your own files (a diff of each file that differs).
const vscode = require("vscode");
const Learn = require("./vendor/learn-runner.js");

const STATE = "emkay.learn";       // {active: {id, lang, hints}, done: {id: true}}
const SCHEME = "emkay-learn";      // the model solution's files, read-only: emkay-learn:/<id>/<lang>/<path>

let data = null;   // {index, lessons, texts, skills}
let view = null;   // the Explorer's lesson view (a webview)
let ctx = null;    // the extension's context
let deps = null;   // what extension.js lends: run, panel, putSkill, skillRoot, out
let busy = false;
let last = null;   // the last check's result

const baseUrl = () => (vscode.workspace.getConfiguration("emkay").get("learn") || "https://blocks.emkay.ai/learn/").replace(/\/?$/, "/");

/** The lessons, their texts and skills – fetched once per session. */
async function lessonsReady() {
  if (data) return data;
  const get = async (p) => {
    const r = await fetch(baseUrl() + p, { cache: "no-cache" });
    if (!r.ok) throw new Error(`${baseUrl()}${p}: ${r.status}`);
    return r.json();
  };
  const [index, texts, skills] = await Promise.all([get("index.json"), get("texts.json"), get("skills.json")]);
  const lessons = {};
  await Promise.all(index.map(async (id) => { lessons[id] = await get(`lessons/${id}.json`); }));
  // projects made only for Blocks (track "blocks") are left out here
  data = { index: index.filter((id) => lessons[id].track !== "blocks"), lessons, texts, skills };
  return data;
}

// --------------------------------------------------------------- texts
/** "da", "pt-br" -> "da-dk", "pt-br": one of the texts' languages, or English. */
function textsLang(want) {
  const langs = Object.keys(data.texts);
  const w = String(want || "en").toLowerCase(), base = w.split("-")[0];
  return langs.find((l) => l === w) || langs.find((l) => l === `${base}-${base}`) || langs.find((l) => l.split("-")[0] === base) || "en-us";
}
const textOf = (id, lang) => (k) => data.texts[lang.toLowerCase()]?.[`learn.${id}.${k}`] ?? data.texts["en-us"]?.[`learn.${id}.${k}`] ?? k;
/** The Code Teacher's own texts (learn.ui.*), in VS Code's language. */
const ui = (k, vars = {}) => String(data.texts[textsLang(vscode.env.language)]?.[`learn.ui.${k}`] ?? data.texts["en-us"]?.[`learn.ui.${k}`] ?? k)
  .replace(/\{(\w+)\}/g, (m, v) => (v in vars ? vars[v] : m));
/** A lesson's text in Python terms when it has one (code_<key>), else the lesson's own. */
function codeText(id, lang) {
  const text = textOf(id, lang);
  return (k) => { const c = text(`code_${k}`); return c !== `code_${k}` ? c : text(k); };
}

const state = () => ctx.globalState.get(STATE) || {};
const keep = (s) => ctx.globalState.update(STATE, s);

/**
 * The language a lesson is done in: the one Emkay speaks, if the lesson has it – else VS Code's,
 * else English. The skill is made in that language (its variables have names in it).
 */
function langFor(lesson) {
  const panel = deps.panel();
  // only the languages the lesson's Python texts (code_*) are in
  const has = (l) => lesson.track === "code" || !!data.texts[l.toLowerCase()]?.[`learn.${lesson.id}.code_problem`];
  lesson = { ...lesson, langs: lesson.langs.filter(has).length ? lesson.langs.filter(has) : lesson.langs };
  for (const want of [panel?.lang, vscode.env.language, "en-US"]) {
    if (!want) continue;
    const base = String(want).split("-")[0].toLowerCase();
    const hit = lesson.langs.find((l) => l.toLowerCase() === String(want).toLowerCase()) || lesson.langs.find((l) => l.split("-")[0] === base);
    if (hit) return hit;
  }
  return lesson.langs[0];
}

// ---------------------------------------------------------- the lessons
/** Emkay: Learn to code… – pick a lesson (or the next one), and it starts as a skill in the editor. */
async function pick() {
  try { await lessonsReady(); } catch (e) {
    vscode.window.showErrorMessage(`Emkay Code: ${e.message}`);
    return;
  }
  const done = state().done || {};
  const items = data.index.map((id, i) => {
    const l = data.lessons[id], text = codeText(id, langFor(l));
    return { id, label: `${done[id] ? "$(pass-filled)" : "$(circle-large-outline)"} ${i + 1}. ${plain(text("title"))}`, detail: plain(text("goal")) };
  });
  const chosen = await vscode.window.showQuickPick(items, { title: ui("pick"), placeHolder: ui("btn_title"), matchOnDetail: true });
  if (chosen) await open(chosen.id);
}

/** Start a lesson: its start as a skill (a new one), the lesson in the Explorer. */
async function open(id) {
  await lessonsReady();
  const lesson = data.lessons[id];
  const lang = langFor(lesson);
  const skill = data.skills[id]?.[lang]?.start;
  if (!lesson || !skill) return;
  const text = codeText(id, lang);
  const files = Object.fromEntries(Object.entries(skill.files).map(([p, s]) => [p, new TextEncoder().encode(s)]));
  const main = `${skill.module}/__init__.py`, mine = `${skill.module}/my_blocks.py`;
  const placed = await deps.putSkill(plain(text("title")), files, [files[mine] ? mine : null, main].filter(Boolean),
    ui("your_turn"));
  if (!placed) return;
  await keep({ ...state(), active: { id, lang, hints: 0 } });
  last = null;
  await vscode.commands.executeCommand("setContext", "emkay.learning", true);
  await vscode.commands.executeCommand("emkay.learn.focus").then(undefined, () => {});
  render();
  speak(text("problem"));
}

async function close() {
  await keep({ ...state(), active: null });
  last = null;
  await vscode.commands.executeCommand("setContext", "emkay.learning", false);
}

/** Emkay says it, when it speaks the lesson's language (the bridge's speak op). */
function speak(s) {
  const panel = deps.panel(), a = state().active;
  if (panel?.ready && a && String(panel.lang || "").toLowerCase() === a.lang.toLowerCase()) {
    panel.op("speak", { text: plain(s) }).catch(() => {});
  }
}

// ------------------------------------------------------------- checking
// What Emkay says to a sentence: the runner's listener, fed from Emkay's
// panel (extension.js hands on its bus and its "what happened").
let skillId = null;
const turns = Learn.listener({
  say: (text) => deps.panel().op("say", { text }),
  mine: (id) => !!skillId && String(id || "").replace(/\.[^.]+$/, "") === skillId.replace(/\.[^.]+$/, ""),
  // the clock at a moment (every day at, on a date): in Emkay's own Python
  clock: (at) => deps.panel().op("python", { code: Learn.clockPython({ skillId, at, lang: state().active?.lang }) }),
});

async function check() {
  const a = state().active;
  if (!a || busy) return;
  busy = true;
  render();
  const lesson = data.lessons[a.id], text = textOf(a.id, a.lang);
  try {
    await vscode.workspace.saveAll(false);
    // the skill in Emkay (Emkay starts if it isn't running – the first time takes a while)
    feedback(ui("starting"));
    const r = await deps.run();
    const panel = deps.panel();
    let broken = null;
    if (!r?.ok) broken = (r?.problems || []).join(" · ") || ui("not_yet");
    else if (String(panel?.lang || "").toLowerCase() !== a.lang.toLowerCase()) {
      broken = vscode.l10n.t("Emkay speaks {0}, and this lesson is in {1}. Change Emkay's language in its settings, or start the lesson again.", panel?.lang || "?", a.lang);
    }
    skillId = r?.skillId || null;
    feedback(ui("checking"));
    const module = data.skills[a.id][a.lang].start.module;
    const files = await skillFiles(deps.skillRoot());
    // the learner's own tests run with pytest, in Emkay's Python
    if (!broken && lesson.tests.some((t) => t.pytest)) await pytestReady(panel);
    last = await Learn.run(lesson, {
      ask: turns.ask, wait: turns.wait, text, ui: (k) => ui(k), variant: "code", broken,
      files, module, lang: a.lang, python: (code) => panel.op("python", { code }),
      onTest: (t, when) => when === "start" && view?.webview.postMessage({ busy: t.id }),
    });
    if (last.ok) await keep({ ...state(), done: { ...(state().done || {}), [a.id]: true } });
    speak(last.ok ? codeText(a.id, a.lang)("done") : last.feedback);
  } catch (e) {
    last = { ok: false, results: [], feedback: e.message || String(e) };
  } finally {
    busy = false;
    render();
  }
}

/** The skill's text files ({path from its root: text}) – for the checks of the Python itself. */
async function skillFiles(root) {
  const out = {};
  if (!root) return out;
  const walk = async (dir, rel, depth) => {
    let entries = [];
    try { entries = await vscode.workspace.fs.readDirectory(dir); } catch { return; }
    for (const [name, type] of entries) {
      if (name.startsWith(".") || ["node_modules", "venv", "build", "dist", "__pycache__"].includes(name)) continue;
      const uri = vscode.Uri.joinPath(dir, name), path = rel ? `${rel}/${name}` : name;
      if (type & vscode.FileType.Directory) { if (depth < 6) await walk(uri, path, depth + 1); }
      else if (/\.(py|intent|dialog|voc|list|jsonl|json|toml|txt|md)$/.test(name)) {
        try { out[path] = new TextDecoder().decode(await vscode.workspace.fs.readFile(uri)); } catch {}
      }
    }
  };
  await walk(root, "", 0);
  return out;
}

/** pytest in Emkay's Python: Pyodide's own package, else from PyPI. */
let pytestLoaded = false;
async function pytestReady(panel) {
  if (pytestLoaded) return;
  await panel.op("python", { code: [
    "try:\n    import pytest\nexcept ImportError:\n    try:\n        import pyodide_js\n        await pyodide_js.loadPackage(\"pytest\")\n" +
    "    except Exception:\n        import micropip\n        await micropip.install(\"pytest\")\n\"ok\""].join("") }).catch(() => {});
  pytestLoaded = true;
}

function hint() {
  const a = state().active;
  if (!a) return;
  const hints = data.lessons[a.id].hints || [];
  const n = Math.min((a.hints || 0) + 1, hints.length + 1);
  keep({ ...state(), active: { ...a, hints: n } }).then(render);
  speak(n <= hints.length ? codeText(a.id, a.lang)(hints[n - 1]) : ui("hint_show"));
}

/** Show me how: the model solution beside your files – a diff of each file that differs. */
async function showHow() {
  const a = state().active;
  if (!a) return;
  const model = data.skills[a.id][a.lang].model, root = deps.skillRoot();
  if (!root) return;
  const shown = [];
  // the Python first, then the sentences and what Emkay says
  const paths = Object.keys(model.files).filter((p) => p.startsWith(`${model.module}/`) && !p.endsWith("skill.json"))
    .sort((x, y) => (y.endsWith(".py") - x.endsWith(".py")) || x.localeCompare(y));
  for (const p of paths) {
    const mine = vscode.Uri.joinPath(root, ...p.split("/"));
    let text = null;
    try { text = new TextDecoder().decode(await vscode.workspace.fs.readFile(mine)); } catch {}
    if (text !== null && text.trim() === model.files[p].trim()) continue;
    const theirs = vscode.Uri.from({ scheme: SCHEME, path: `/${a.id}/${a.lang}/${p}` });
    const name = p.split("/").pop();
    if (text === null) await vscode.window.showTextDocument(theirs, { preview: false, viewColumn: vscode.ViewColumn.One });
    else await vscode.commands.executeCommand("vscode.diff", theirs, mine, `${name}: ${ui("model")} ↔ ${ui("yours")}`, { preview: false, viewColumn: vscode.ViewColumn.One });
    shown.push(name);
  }
  feedback(shown.length ? ui("how_code", { files: shown.join(", ") }) : ui("how_same"));
}

function next() {
  const a = state().active;
  const i = data.index.indexOf(a?.id);
  if (i >= 0 && i < data.index.length - 1) open(data.index[i + 1]);
  else close().then(render);
}

// ------------------------------------------------------------- the view
const plain = (s) => String(s ?? "").replace(/\*/g, "");
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
const html = (s) => esc(s).replace(/\*([^*]+)\*/g, "<em>$1</em>");

function feedback(s) { view?.webview.postMessage({ feedback: html(s) }); }

/** The lesson as the view shows it. */
function render() {
  if (!view || !data) return;
  const a = state().active;
  if (!a) { view.webview.postMessage({ none: html(ui("btn_title")), start: esc(ui("pick")) }); return; }
  const lesson = data.lessons[a.id], text = codeText(a.id, a.lang), hints = lesson.hints || [];
  const n = data.index.indexOf(a.id);
  // the checks of the blocks themselves don't apply to Python: only what Emkay is asked
  const tests = lesson.tests.filter((t) => Learn.forPlace(t, "code")).map((t) => {
    const r = last?.results.find((x) => x.id === t.id);
    return { id: t.id, mark: !r ? "○" : r.skipped ? "–" : r.ok ? "✓" : "✗", cls: !r ? "" : r.skipped ? "skipped" : r.ok ? "ok" : "bad",
             label: html(text(`test_${t.id}`)), heard: r?.said ? esc(ui("heard", { said: r.said, heard: r.heard || "…" })) : "" };
  });
  const h = a.hints || 0;
  view.webview.postMessage({ lesson: {
    step: esc(ui("lesson_n", { n: n + 1, all: data.index.length })),
    title: `${lesson.icon || ""} ${html(text("title"))}`, problem: html(text("problem")), goal: html(text("goal")), tests,
    result: last ? { ok: last.ok, text: `<b>${esc(last.ok ? "✓ " + ui("passed") : ui("not_yet"))}</b> ` + html(last.ok ? text("done") : last.feedback) } : null,
    hint: h ? `<span class="l">${esc(ui("hint_n", { n: h, all: hints.length + 1 }))}</span> ` + html(h <= hints.length ? text(hints[h - 1]) : ui("hint_show_code")) : "",
    busy,
    labels: { check: esc(ui("check")), hint: esc(ui("hint")), show: esc(ui("show")), next: esc(n === data.index.length - 1 ? ui("leave") : ui("next")), leave: esc(ui("leave")) },
    canHint: h <= hints.length && !last?.ok, nudge: !!last && !last.ok, showFirst: h > hints.length, next: !!last?.ok,
  } });
}

class LessonView {
  resolveWebviewView(v) {
    view = v;
    v.webview.options = { enableScripts: true };
    const nonce = Math.random().toString(36).slice(2);
    v.webview.html = `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'">
<style>
body { font-family: var(--vscode-font-family); font-size: 13px; color: var(--vscode-foreground); padding: 4px 8px 12px; }
em { font-style: normal; color: var(--vscode-textLink-foreground); }
.step { font-size: 11px; opacity: .7; }
h3 { margin: 4px 0 6px; font-size: 15px; font-weight: 600; }
.goal { font-size: 11px; opacity: .75; }
ul { list-style: none; padding: 0; margin: 8px 0; }
li { margin: 3px 0; } li .m { display: inline-block; width: 1.3em; }
li.ok .m { color: var(--vscode-testing-iconPassed); } li.bad .m { color: var(--vscode-testing-iconFailed); } li.skipped { opacity: .5; }
li small { display: block; margin-left: 1.3em; opacity: .7; }
.box { padding: 6px 8px; border-radius: 6px; border: 1px solid var(--vscode-panel-border); margin: 8px 0; }
.box.ok { border-color: var(--vscode-testing-iconPassed); } .box.bad { border-color: var(--vscode-testing-iconFailed); }
.hint { border-color: var(--vscode-editorWarning-foreground); } .l { font-size: 11px; opacity: .7; }
button { font: inherit; color: var(--vscode-button-secondaryForeground); background: var(--vscode-button-secondaryBackground); border: 0; border-radius: 3px; padding: 4px 10px; margin: 0 4px 6px 0; cursor: pointer; }
button.go { color: var(--vscode-button-foreground); background: var(--vscode-button-background); }
button.nudge { outline: 1px solid var(--vscode-editorWarning-foreground); }
button:disabled { opacity: .5; cursor: default; }
[hidden] { display: none !important; }
</style></head><body>
<div id="none" hidden><p id="none-text"></p><button class="go" id="start"></button></div>
<div id="lesson" hidden>
  <div class="step" id="step"></div><h3 id="title"></h3>
  <p id="problem"></p><p class="goal" id="goal"></p>
  <ul id="tests"></ul>
  <div class="box" id="feedback" hidden></div>
  <div class="box hint" id="hint" hidden></div>
  <button class="go" id="check"></button><button id="hintbtn"></button><button id="show"></button><button class="go" id="next" hidden></button><button id="leave"></button>
</div>
<script nonce="${nonce}">
const vscode = acquireVsCodeApi(), $ = (id) => document.getElementById(id);
for (const id of ["check", "hintbtn", "show", "next", "leave", "start"]) $(id).onclick = () => vscode.postMessage({ cmd: id });
addEventListener("message", (e) => {
  const m = e.data;
  if (m.none !== undefined) { $("lesson").hidden = true; $("none").hidden = false; $("none-text").innerHTML = m.none; $("start").textContent = m.start; return; }
  if (m.feedback !== undefined) { $("feedback").hidden = false; $("feedback").className = "box"; $("feedback").innerHTML = m.feedback; return; }
  if (m.busy) { const li = document.querySelector('li[data-id="' + m.busy + '"]'); if (li) li.querySelector(".m").textContent = "⏳"; return; }
  const l = m.lesson; if (!l) return;
  $("none").hidden = true; $("lesson").hidden = false;
  $("step").innerHTML = l.step; $("title").innerHTML = l.title; $("problem").innerHTML = l.problem; $("goal").innerHTML = l.goal;
  $("tests").innerHTML = l.tests.map((t) => '<li data-id="' + t.id + '" class="' + t.cls + '"><span class="m">' + t.mark + "</span>" + t.label + (t.heard ? "<small>" + t.heard + "</small>" : "") + "</li>").join("");
  $("feedback").hidden = !l.result; if (l.result) { $("feedback").className = "box " + (l.result.ok ? "ok" : "bad"); $("feedback").innerHTML = l.result.text; }
  $("hint").hidden = !l.hint; $("hint").innerHTML = l.hint;
  $("check").textContent = l.labels.check; $("check").disabled = l.busy;
  $("hintbtn").textContent = l.labels.hint; $("hintbtn").hidden = !l.canHint; $("hintbtn").classList.toggle("nudge", l.nudge);
  $("show").textContent = l.labels.show; $("show").classList.toggle("go", l.showFirst);
  $("next").textContent = l.labels.next; $("next").hidden = !l.next; $("leave").textContent = "✕"; $("leave").title = l.labels.leave;
});
vscode.postMessage({ cmd: "ready" });
</script></body></html>`;
    v.webview.onDidReceiveMessage(async (m) => {
      if (m.cmd === "ready") { try { await lessonsReady(); } catch {} render(); }
      else if (m.cmd === "check") check();
      else if (m.cmd === "hintbtn") hint();
      else if (m.cmd === "show") showHow();
      else if (m.cmd === "next") next();
      else if (m.cmd === "leave") close().then(render);
      else if (m.cmd === "start") pick();
    });
  }
}

/** The model solution's files, read-only (Show me how). */
class ModelFiles {
  provideTextDocumentContent(uri) {
    const [, id, lang, ...rest] = uri.path.split("/");
    return data?.skills[id]?.[lang]?.model.files[rest.join("/")] ?? "";
  }
}

/**
 * @param {vscode.ExtensionContext} context
 * @param {{run: () => Promise<{ok, skillId, problems}>, panel: () => any, putSkill: (name, files, open, message) => Promise<boolean>, skillRoot: () => vscode.Uri | null}} lend
 * @returns {{onBus: (msg) => void, onHappened: (m) => void}} what Emkay's panel hands on
 */
function register(context, lend) {
  ctx = context;
  deps = lend;
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider("emkay.learn", new LessonView()),
    vscode.workspace.registerTextDocumentContentProvider(SCHEME, new ModelFiles()),
    vscode.commands.registerCommand("emkay.learnToCode", () => pick()),
  );
  vscode.commands.executeCommand("setContext", "emkay.learning", !!state().active);
  return { onBus: (msg) => turns.onBus(msg), onHappened: (m) => turns.onHappened(m) };
}

module.exports = { register };
