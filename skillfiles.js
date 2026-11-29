// Help with a skill's own files (#9): what beginners get wrong most is a file
// name that doesn't match, or a dialog missing in a language – and in the
// browser no Python language server knows OVOS. So, for the skill's Python:
//   - Ctrl+click on "hello.intent" / speak_dialog("hello") opens the file
//     under locale/<lang>/ (the editor's language first),
//   - a squiggle when it is missing in one of the skill's languages, with a
//     quick fix that makes it, and a hint on a file in locale/ nobody uses,
//   - a hover with the file's lines, and a short explanation of the OVOS
//     calls beginners meet first,
//   - "emkay-intent": a new intent handler, whose two files the quick fix makes.
// Plain JavaScript and the VS Code API, so the same on vscode.dev and a PC.
const vscode = require("vscode");

const t = (msg, ...args) => vscode.l10n.t(msg, ...args);

/** Where a skill keeps its files: locale/<lang>/…, or the older dialog/<lang>/ and vocab/<lang>/. */
const ROOTS = ["locale", "dialog", "vocab"];
/** The kinds of file the Python names, and so the ones we check. */
const KINDS = [".intent", ".dialog", ".voc"];

/**
 * The files the Python names, with where the name is: [{name, start, end}],
 * start/end being offsets of the name inside its quotes.
 */
function referencesIn(text) {
  const refs = [];
  const add = (m, group, name) => {
    const [s, e] = m.indices[group];
    refs.push({ name, start: s, end: e });
  };
  const str = `(["'])([\\w.-]+)\\`;
  // @intent_handler("hello.intent"), the older intent_file_handler, register_intent_file
  for (const m of text.matchAll(new RegExp(`\\b(?:intent_handler|intent_file_handler|register_intent_file)\\s*\\(\\s*${str}1`, "gd"))) {
    if (m[2].endsWith(".intent")) add(m, 2, m[2]);
  }
  // speak_dialog("hello"), get_response("ask"), ask_yesno("sure") – a name, not a sentence
  for (const m of text.matchAll(new RegExp(`\\b(?:speak_dialog|get_response|ask_yesno)\\s*\\(\\s*(?:dialog\\s*=\\s*)?${str}1`, "gd"))) {
    add(m, 2, m[2].endsWith(".dialog") ? m[2] : `${m[2]}.dialog`);
  }
  // IntentBuilder(...).require("Weather").optionally("Location"), voc_match(utt, "Yes")
  for (const m of text.matchAll(new RegExp(`\\.(?:require|optionally)\\s*\\(\\s*${str}1`, "gd"))) add(m, 2, `${m[2]}.voc`);
  for (const m of text.matchAll(new RegExp(`\\bvoc_match\\s*\\([^,()]+,\\s*${str}1`, "gd"))) add(m, 2, `${m[2]}.voc`);
  for (const m of text.matchAll(/\.one_of\s*\(([^)]*)\)/gd)) {
    const base = m.indices[1][0];
    for (const s of m[1].matchAll(/(["'])([\w.-]+)\1/gd)) {
      refs.push({ name: `${s[2]}.voc`, start: base + s.indices[2][0], end: base + s.indices[2][1] });
    }
  }
  return refs;
}

/** True if the Python names some files by a variable or an f-string: then we can't say a file is unused. */
function namesByVariable(text) {
  return /\b(?:speak_dialog|get_response|ask_yesno|voc_match|intent_handler)\s*\(\s*(?:dialog\s*=\s*)?(?:f["']|[A-Za-z_][\w.]*\s*[,)+%])/.test(text);
}

/**
 * The skill's language folders and the files in each:
 * [{lang: "da-DK", dir: Uri, files: Map("hello.dialog" -> {uri, rel})}], rel being
 * the path below the language folder ("hello.dialog", "dialog/hello.dialog").
 */
async function indexOf(folder) {
  const langs = [];
  for (const root of ROOTS) {
    let dirs = [];
    try { dirs = await vscode.workspace.fs.readDirectory(vscode.Uri.joinPath(folder, root)); } catch { continue; }
    for (const [lang, type] of dirs) {
      if (!(type & vscode.FileType.Directory)) continue;
      const dir = vscode.Uri.joinPath(folder, root, lang);
      let entry = langs.find((l) => l.lang.toLowerCase() === lang.toLowerCase());
      if (!entry) langs.push(entry = { lang, dir, files: new Map() });
      await walk(dir, "", entry.files);
    }
  }
  return langs;
}

async function walk(dir, rel, files) {
  let entries = [];
  try { entries = await vscode.workspace.fs.readDirectory(dir); } catch { return; }
  for (const [name, type] of entries) {
    const uri = vscode.Uri.joinPath(dir, name), path = rel ? `${rel}/${name}` : name;
    if (type & vscode.FileType.Directory) await walk(uri, path, files);
    else if (!files.has(name)) files.set(name, { uri, rel: path });
  }
}

/** The language folders, the editor's language first, then English, then the rest. */
function ordered(langs) {
  const want = (vscode.env.language || "en").toLowerCase(), base = want.split("-")[0];
  const rank = (l) => {
    const x = l.lang.toLowerCase().replace("_", "-");
    if (x === want) return 0;
    if (x.split("-")[0] === base) return 1;
    if (x.split("-")[0] === "en") return 2;
    return 3;
  };
  return [...langs].sort((a, b) => rank(a) - rank(b) || a.lang.localeCompare(b.lang));
}

/** "Danish", "dansk" … in the editor's language. */
function langName(code) {
  try { return new Intl.DisplayNames([vscode.env.language], { type: "language" }).of(code.replace("_", "-")) || code; } catch { return code; }
}

/** The Python files of the skill's package, but not its tests. */
async function pythonFiles(folder) {
  const out = [];
  async function go(dir) {
    let entries = [];
    try { entries = await vscode.workspace.fs.readDirectory(dir); } catch { return; }
    for (const [name, type] of entries) {
      if (name.startsWith(".") || name === "__pycache__" || /^(tests?|locale|venv|\.venv|build|dist)$/.test(name)) continue;
      const uri = vscode.Uri.joinPath(dir, name);
      if (type & vscode.FileType.Directory) await go(uri);
      else if (name.endsWith(".py")) out.push(uri);
    }
  }
  await go(folder);
  return out;
}

/** A file's text: the editor's (with unsaved changes) when it is open. */
async function textOf(uri) {
  const open = vscode.workspace.textDocuments.find((d) => d.uri.toString() === uri.toString());
  if (open) return open.getText();
  try { return new TextDecoder().decode(await vscode.workspace.fs.readFile(uri)); } catch { return ""; }
}

/** The OVOS calls a beginner meets first, explained on hover. */
function apiText(word) {
  switch (word) {
    case "intent_handler": return t("The function below runs when someone says one of the sentences in the .intent file – or, with an IntentBuilder, the words it requires.");
    case "speak_dialog": return t("Says a line from locale/<language>/<name>.dialog, picked at random – in the language Emkay speaks. Words in curly brackets in it are filled from the data you give it.");
    case "speak": return t("Says exactly this text, in one language only. For a skill in several languages, use speak_dialog.");
    case "get_response": return t("Says the dialog and waits for an answer: returns what was said, or None if nothing was.");
    case "ask_yesno": return t("Says the dialog and waits for yes or no: returns \"yes\", \"no\", what was said otherwise, or None.");
    case "voc_match": return t("True if the sentence has one of the words in locale/<language>/<name>.voc.");
    case "settings": return t("The skill's settings: a dict that is kept between restarts (settings.json).");
    case "schedule_event": return t("Runs a function later, once – after some seconds, or at a time. schedule_repeating_event runs it again and again.");
    case "IntentBuilder": return t("An intent from words (Adapt): .require(\"Weather\") needs a word from Weather.voc, .optionally(\"Place\") may have one.");
    default: return null;
  }
}
const MANUAL = "https://openvoiceos.github.io/ovos-technical-manual/";

class SkillFiles {
  /** @param {() => Promise<any>} findSkill */
  constructor(findSkill) {
    this.findSkill = findSkill;
    this.diagnostics = vscode.languages.createDiagnosticCollection("emkay");
    /** @type {WeakMap<vscode.Diagnostic, {name: string, missing: any[], from: any}>} */
    this.fixes = new WeakMap();
    this.skill = null;
    this.langs = [];
    this.timer = null;
  }

  /** Look again, a little later (saving all, or typing, comes in bursts). */
  soon(ms = 600) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.refresh().catch(() => {}), ms);
  }

  inSkill(uri) {
    return !!this.skill && uri.toString().startsWith(this.skill.folder.toString() + "/");
  }

  /** The file a name in the Python stands for, in each language: [{lang, file|null}]. */
  where(name) {
    return ordered(this.langs).map((l) => ({ l, file: l.files.get(name) || null }));
  }

  async refresh() {
    this.skill = await this.findSkill();
    this.diagnostics.clear();
    if (!this.skill) { this.langs = []; return; }
    this.langs = await indexOf(this.skill.folder);
    if (!this.langs.length) return;   // no locale/ at all: nothing to say yet
    const used = new Set();
    let dynamic = false;
    for (const uri of await pythonFiles(this.skill.folder)) {
      const text = await textOf(uri);
      dynamic = dynamic || namesByVariable(text);
      const lines = lineStarts(text);
      const diags = [];
      for (const ref of referencesIn(text)) {
        used.add(ref.name);
        const at = this.where(ref.name);
        const missing = at.filter((x) => !x.file).map((x) => x.l);
        if (!missing.length) continue;
        const range = new vscode.Range(pos(lines, ref.start), pos(lines, ref.end));
        const d = missing.length === at.length
          ? new vscode.Diagnostic(range, t("There is no {0} in locale/ – the quick fix makes it.", ref.name), vscode.DiagnosticSeverity.Warning)
          : new vscode.Diagnostic(range, t("{0} is missing in {1}.", ref.name, missing.map((l) => langName(l.lang)).join(", ")), vscode.DiagnosticSeverity.Warning);
        d.source = "Emkay";
        d.code = "emkay.missing";
        this.fixes.set(d, { name: ref.name, missing, from: at.find((x) => x.file) || null });
        diags.push(d);
      }
      this.diagnostics.set(uri, diags);
    }
    // a file nobody uses – only when every name in the Python is plain to see
    if (dynamic || !used.size) return;
    for (const l of this.langs) {
      for (const [name, f] of l.files) {
        if (!KINDS.some((k) => name.endsWith(k)) || used.has(name)) continue;
        const d = new vscode.Diagnostic(new vscode.Range(0, 0, 0, 0),
          t("{0} isn't used: nothing in the skill's Python names it.", name), vscode.DiagnosticSeverity.Hint);
        d.source = "Emkay";
        this.diagnostics.set(f.uri, [...(this.diagnostics.get(f.uri) || []), d]);
      }
    }
  }
}

function lineStarts(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === "\n") starts.push(i + 1);
  return starts;
}
function pos(starts, offset) {
  let lo = 0, hi = starts.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= offset) lo = mid; else hi = mid - 1; }
  return new vscode.Position(lo, offset - starts[lo]);
}

/** The names in a document, with their ranges. */
function refsOf(doc) {
  const text = doc.getText();
  return referencesIn(text).map((r) => ({ ...r, range: new vscode.Range(doc.positionAt(r.start), doc.positionAt(r.end)) }));
}

class Links {
  constructor(sf) { this.sf = sf; }
  provideDocumentLinks(doc) {
    if (!this.sf.inSkill(doc.uri)) return [];
    const links = [];
    for (const r of refsOf(doc)) {
      const hit = this.sf.where(r.name).find((x) => x.file);
      if (!hit) continue;
      const link = new vscode.DocumentLink(r.range, hit.file.uri);
      link.tooltip = t("Open {0} ({1})", hit.file.rel, langName(hit.l.lang));
      links.push(link);
    }
    return links;
  }
}

class Hovers {
  constructor(sf) { this.sf = sf; }
  async provideHover(doc, position) {
    if (!this.sf.inSkill(doc.uri)) return null;
    const ref = refsOf(doc).find((r) => r.range.contains(position));
    if (ref) {
      const at = this.sf.where(ref.name);
      const md = new vscode.MarkdownString();
      const first = at.find((x) => x.file);
      if (!first) return new vscode.Hover(md.appendMarkdown(t("There is no {0} in locale/ – the quick fix makes it.", ref.name)), ref.range);
      md.appendMarkdown(`**${first.file.rel}** · ${langName(first.l.lang)}\n`);
      const lines = (await textOf(first.file.uri)).split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith("#"));
      md.appendCodeblock(lines.slice(0, 8).join("\n") + (lines.length > 8 ? "\n…" : ""), "text");
      const missing = at.filter((x) => !x.file).map((x) => langName(x.l.lang));
      const also = at.filter((x) => x.file && x !== first).map((x) => langName(x.l.lang));
      if (also.length) md.appendMarkdown(t("Also in: {0}", also.join(", ")) + "  \n");
      if (missing.length) md.appendMarkdown(t("Missing in: {0}", missing.join(", ")));
      return new vscode.Hover(md, ref.range);
    }
    const range = doc.getWordRangeAtPosition(position, /[A-Za-z_]\w*/);
    if (!range) return null;
    const word = doc.getText(range), text = apiText(word);
    if (!text) return null;
    const before = range.start.character > 0 ? doc.lineAt(range.start.line).text[range.start.character - 1] : "";
    const after = doc.lineAt(range.start.line).text.slice(range.end.character).trimStart()[0];
    // self.speak_dialog(…), @intent_handler(…), IntentBuilder(…), self.settings – not a word of your own
    if (!(before === "." || before === "@" || after === "(")) return null;
    const md = new vscode.MarkdownString(`**${word}** – `).appendText(text).appendMarkdown(`\n\n[${t("OVOS technical manual")}](${MANUAL})`);
    return new vscode.Hover(md, range);
  }
}

class Fixes {
  constructor(sf) { this.sf = sf; }
  provideCodeActions(doc, range, context) {
    const out = [];
    for (const d of context.diagnostics) {
      const fix = d.code === "emkay.missing" && this.sf.fixes.get(d);
      if (!fix) continue;
      const a = new vscode.CodeAction(fix.missing.length === this.sf.langs.length
        ? t("Make {0}", fix.name)
        : t("Make {0} in {1}", fix.name, fix.missing.map((l) => langName(l.lang)).join(", ")), vscode.CodeActionKind.QuickFix);
      a.diagnostics = [d];
      a.isPreferred = true;
      a.command = { command: "emkay.makeSkillFile", title: a.title, arguments: [fix] };
      out.push(a);
    }
    return out;
  }
}

/**
 * The quick fix: the file in each language it is missing in – a copy of it from
 * another language (to put in that language's words), or empty – then open it.
 */
async function makeSkillFile(sf, fix) {
  const enc = new TextEncoder();
  const text = fix.from ? await textOf(fix.from.file.uri) : "";
  const rel = fix.from ? fix.from.file.rel : fix.name;
  const made = [];
  for (const l of fix.missing) {
    const uri = vscode.Uri.joinPath(l.dir, ...rel.split("/"));
    try { await vscode.workspace.fs.stat(uri); continue; } catch {}
    await vscode.workspace.fs.writeFile(uri, enc.encode(text));
    made.push({ l, uri });
  }
  await sf.refresh();
  if (!made.length) return;
  const open = ordered(made.map((m) => m.l)).map((l) => made.find((m) => m.l === l))[0];
  await vscode.window.showTextDocument(open.uri);
  if (fix.from) {
    vscode.window.showInformationMessage(t("{0} is copied from {1} into {2} – put it in each language's own words.",
      fix.name, langName(fix.from.l.lang), made.map((m) => langName(m.l.lang)).join(", ")));
  } else if (fix.name.endsWith(".intent")) {
    vscode.window.showInformationMessage(t("Write the sentences people say in {0}, one per line. (a|b) means a or b.", fix.name));
  } else if (fix.name.endsWith(".dialog")) {
    vscode.window.showInformationMessage(t("Write what the skill says in {0}, one line each – Emkay picks one at random.", fix.name));
  }
}

/** "emkay-intent": a new intent handler – the quick fix then makes its two files. */
class IntentSnippet {
  constructor(sf) { this.sf = sf; }
  provideCompletionItems(doc, position) {
    if (!this.sf.inSkill(doc.uri)) return [];
    const range = doc.getWordRangeAtPosition(position, /[\w-]+/);
    const word = range ? doc.getText(range) : "";
    if (!/^e(m(k(a(y(-[\w-]*)?)?)?)?)?$/.test(word)) return [];
    const item = new vscode.CompletionItem({ label: "emkay-intent", description: t("a new intent") }, vscode.CompletionItemKind.Snippet);
    const indent = /^\s*/.exec(doc.lineAt(position.line).text)[0];
    item.insertText = new vscode.SnippetString(
      `@intent_handler("\${1:name}.intent")\n${indent}def handle_\${1/[^A-Za-z0-9_]/_/g}(self, message):\n` +
      `${indent}    """\${2:Someone said one of the sentences in \${1}.intent.}"""\n${indent}    self.speak_dialog("\${1}")\$0`);
    item.detail = t("A new intent: what people say goes in name.intent, the answer in name.dialog – the quick fix makes both.");
    item.filterText = "emkay-intent";
    if (range) item.range = range;
    const text = doc.getText();
    if (!/^\s*from\s+ovos_workshop\.decorators\s+import\s+.*\bintent_handler\b/m.test(text)) {
      const lines = text.split("\n");
      let at = 0;
      for (let i = 0; i < lines.length; i++) if (/^(from|import) /.test(lines[i])) at = i + 1;
      item.additionalTextEdits = [vscode.TextEdit.insert(new vscode.Position(at, 0), "from ovos_workshop.decorators import intent_handler\n")];
    }
    return [item];
  }
}

/**
 * Turn it all on. Returns refresh(), for the extension to call when the skill
 * changes in ways VS Code doesn't tell (a skill kept in the browser).
 */
function register(context, findSkill) {
  const sf = new SkillFiles(findSkill);
  const py = { language: "python" };
  context.subscriptions.push(
    sf.diagnostics,
    vscode.languages.registerDocumentLinkProvider(py, new Links(sf)),
    vscode.languages.registerHoverProvider(py, new Hovers(sf)),
    vscode.languages.registerCodeActionsProvider(py, new Fixes(sf), { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }),
    vscode.languages.registerCompletionItemProvider(py, new IntentSnippet(sf), "-"),
    vscode.commands.registerCommand("emkay.makeSkillFile", (fix) => makeSkillFile(sf, fix)),
    vscode.workspace.onDidChangeTextDocument((e) => { if (e.document.languageId === "python" && sf.inSkill(e.document.uri)) sf.soon(); }),
    vscode.workspace.onDidSaveTextDocument((doc) => { if (sf.inSkill(doc.uri)) sf.soon(200); }),
    vscode.workspace.onDidCreateFiles(() => sf.soon(200)),
    vscode.workspace.onDidDeleteFiles(() => sf.soon(200)),
    vscode.workspace.onDidRenameFiles(() => sf.soon(200)),
    vscode.workspace.onDidChangeWorkspaceFolders(() => sf.soon(200)),
  );
  const watcher = vscode.workspace.createFileSystemWatcher("**/{locale,dialog,vocab}/**");
  context.subscriptions.push(watcher, watcher.onDidCreate(() => sf.soon()), watcher.onDidDelete(() => sf.soon()));
  sf.soon(1500);
  return () => sf.soon(300);
}

module.exports = { register, referencesIn, namesByVariable };
