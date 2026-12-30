// Emkay Terminal in VS Code (code#25): the same terminal as in Emkay's own
// panel (emkay-voice/terminal), as a VS Code terminal.
//
// A Pseudoterminal over the bridge to the Emkay next to the code (web/dev.js's
// term_* ops) – no node-pty, no process on this computer, so it works in
// vscode.dev too. What the session writes comes back as "term" messages; what
// only an editor can do for it – the clipboard, opening an address, saving a
// download, choosing files to upload – is done here.
//
// And what makes it fit Emkay Code (code#27): `nano <file>` opens VS Code's own
// editor on Emkay's file (the emkay-live: file system, read and written through
// the bridge's term_fs, so a save goes through the terminal's overlay like
// nano's), `file:line` in tracebacks and logs are links – to the skill in the
// workspace when it is yours, otherwise to Emkay's file – and `emkay export`
// puts the skill into the workspace as a folder.
const vscode = require("vscode");

let count = 0;
const SCHEME = "emkay-live";
/** The open Emkay terminals, the last one last (for *Reload* after a save). */
const ptys = new Set();
/** A new Emkay terminal (set by register()). */
let makePty = null;

/**
 * Type a line into the Emkay terminal – the last one used, or a new one, where the line goes in
 * once it has started – so what Emkay Code does for you (reload, export, diff) is seen there.
 */
function runInTerminal(line) {
  const pty = [...ptys].pop();
  if (pty?.p) return pty.handleInput(line + "\r");
  const fresh = makePty();
  fresh.pending = line + "\r";
  vscode.window.createTerminal({ name: "Emkay Terminal", pty: fresh, iconPath: new vscode.ThemeIcon("terminal") }).show();
}

// base64, in VS Code for the Web too (no Buffer there)
const fromB64 = (s) => Uint8Array.from(atob(s || ""), (c) => c.charCodeAt(0));
function toB64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/**
 * @param {vscode.ExtensionContext} context
 * @param {object} o
 * @param {() => Promise<object>} o.panel  the Emkay panel, opened and ready (its op())
 * @param {(fn: (m: object) => void) => () => void} o.listen  "term" messages from Emkay
 * @param {(s: string, ...v: any[]) => string} o.t  vscode.l10n.t
 */
function register(context, { panel, listen, t }) {
  const make = () => new EmkayPty({ panel, listen, t });
  makePty = make;
  const fs = new LiveFS({ panel, t });
  context.subscriptions.push(
    vscode.workspace.registerFileSystemProvider(SCHEME, fs, { isCaseSensitive: true }),
    vscode.window.registerTerminalLinkProvider(new Links()),
    vscode.window.registerTerminalProfileProvider("emkay.terminal", {
      provideTerminalProfile: () => new vscode.TerminalProfile({ name: "Emkay Terminal", pty: make(), iconPath: new vscode.ThemeIcon("terminal") }),
    }),
    vscode.commands.registerCommand("emkay.openTerminal", () => {
      vscode.window.createTerminal({ name: "Emkay Terminal", pty: make(), iconPath: new vscode.ThemeIcon("terminal") }).show();
    }),
  );
}

/** Emkay has started again: each open terminal gets a new session in it. */
function again() {
  for (const pty of ptys) pty.start().catch(() => {});
}

class EmkayPty {
  constructor({ panel, listen, t }) {
    this.panel = panel;
    this.listen = listen;
    this.t = t;
    this.sid = `code-${++count}`;
    this.writeEmitter = new vscode.EventEmitter();
    this.closeEmitter = new vscode.EventEmitter();
    this.onDidWrite = this.writeEmitter.event;
    this.onDidClose = this.closeEmitter.event;
    this.p = null;
    this.off = null;
    this.size = { columns: 80, rows: 24 };
    this.pending = null;   // a line to type once the session has started (LiveFS's *Reload it*)
    ptys.add(this);
  }

  say(text) { this.writeEmitter.fire(text.replace(/\n/g, "\r\n") + "\r\n"); }

  async open(dims) {
    if (dims) this.size = dims;
    const t = this.t;
    this.say(`\x1b[2m${t("Connecting to Emkay…")}\x1b[0m`);
    try {
      this.p = await this.panel();
      this.off = this.listen((m) => this.onTerm(m));
      await this.start();
      if (this.pending) { this.handleInput(this.pending); this.pending = null; }
    } catch (e) {
      this.say(`\x1b[31m${t("Emkay Terminal couldn't start: {0}", String(e.message || e))}\x1b[0m`);
    }
  }

  async start() {
    const t = this.t;
    const go = () => this.p.op("term_open", { sid: this.sid, cols: this.size.columns, rows: this.size.rows });
    try {
      await go();
    } catch (e) {
      const why = String(e.message || e);
      if (why === "locked") {
        this.say(`\x1b[33m${t("The settings are locked – unlock them in the Emkay panel, and open the terminal again.")}\x1b[0m`);
        return;
      }
      if (why !== "not turned on") throw e;
      const yes = t("Turn it on");
      const pick = await vscode.window.showInformationMessage(
        t("Emkay Terminal isn't turned on in this Emkay yet. Turn it on? It is installed like a skill."), yes);
      if (pick !== yes) { this.closeEmitter.fire(); return; }
      this.say(`\x1b[2m${t("Turning it on…")}\x1b[0m`);
      const out = await this.p.op("term_turn_on");
      if (!out || !out.ok) throw new Error(out?.error || "?");
      await go();
    }
  }

  handleInput(data) { this.p?.op("term_input", { sid: this.sid, data }).catch(() => {}); }

  setDimensions(dims) {
    this.size = dims;
    this.p?.op("term_resize", { sid: this.sid, cols: dims.columns, rows: dims.rows }).catch(() => {});
  }

  close() {
    ptys.delete(this);
    this.off?.();
    this.p?.op("term_close", { sid: this.sid }).catch(() => {});
  }

  /** A "term" message from Emkay: what our session writes, and what it asks for. */
  async onTerm(msg) {
    let m;
    try { m = JSON.parse(msg.payload); } catch { return; }
    if (m.id !== this.sid) return;
    if (m.data) this.writeEmitter.fire(m.data);
    if (m.closed) { this.off?.(); this.closeEmitter.fire(); }
    if (m.clip !== undefined) vscode.env.clipboard.writeText(m.clip);
    // nano <file>: VS Code's own editor on Emkay's file; this terminal is where *Reload* goes
    if (m.edit) {
      ptys.delete(this); ptys.add(this);
      await vscode.window.showTextDocument(vscode.Uri.from({ scheme: SCHEME, path: m.edit }));
    }
    if (m.export) await this.exportToWorkspace(m.export, fromB64(msg.data64));
    if (m.open) vscode.env.openExternal(vscode.Uri.parse(m.open));
    if (m.download) {
      const where = await vscode.window.showSaveDialog({ defaultUri: vscode.Uri.joinPath(
        vscode.workspace.workspaceFolders?.[0]?.uri || vscode.Uri.file("/"), m.download) });
      if (where) await vscode.workspace.fs.writeFile(where, fromB64(msg.data64));
    }
    if (m.ask) {
      const answer = (value) => this.p.op("term_answer", { aid: m.aid, value }).catch(() => {});
      if (m.ask === "paste") answer(await vscode.env.clipboard.readText());
      else if (m.ask === "upload") {
        const picked = await vscode.window.showOpenDialog({ canSelectMany: true }) || [];
        const files = [];
        for (const uri of picked) {
          files.push({ name: uri.path.split("/").pop(), data: toB64(await vscode.workspace.fs.readFile(uri)) });
        }
        answer(files);
      } else answer(null);   // a folder (mount) can only be given in Emkay's own page
    }
  }

  /** emkay export <skill>: the skill, with your changes, as a folder in the workspace. */
  async exportToWorkspace(name, zip) {
    const t = this.t;
    const ws = vscode.workspace.workspaceFolders?.[0];
    if (!ws) return;   // the zip is in ~/export, and `download` gets it out
    let dest = vscode.Uri.joinPath(ws.uri, name);
    for (let n = 2; await exists(dest); n++) dest = vscode.Uri.joinPath(ws.uri, `${name}-${n}`);
    for (const [path, bytes] of Object.entries(await unzipRaw(zip))) {
      const inside = path.split("/").slice(1);   // the zip has the skill in one folder: <name>/…
      if (inside.length) await vscode.workspace.fs.writeFile(vscode.Uri.joinPath(dest, ...inside), bytes);
    }
    vscode.commands.executeCommand("revealInExplorer", dest).then(undefined, () => {});
    vscode.window.showInformationMessage(t("{0} is in your workspace now, as a folder.", dest.path.split("/").pop()));
  }
}

async function exists(uri) {
  try { await vscode.workspace.fs.stat(uri); return true; } catch { return false; }
}

/** A zip's files as they are: {path: bytes}. Stored or deflated, as Python's zipfile and Blocks make them. */
async function unzipRaw(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && dv.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip");
  const count = dv.getUint16(end + 10, true);
  let p = dv.getUint32(end + 16, true);
  const files = {};
  for (let i = 0; i < count; i++) {
    const method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true), extra = dv.getUint16(p + 30, true), comment = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extra + comment;
    if (name.endsWith("/")) continue;
    const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
    let data = bytes.subarray(start, start + size);
    if (method === 8) data = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
    else if (method !== 0) continue;
    files[name] = data;
  }
  return files;
}

/**
 * emkay-live:/opt/emkay/skills/… – Emkay's files, the way its terminal sees them, read and
 * written through the bridge (term_fs). A save goes through the terminal's overlay, so it is
 * kept and survives an update; a file in a skill offers to reload it.
 */
class LiveFS {
  constructor({ panel, t }) {
    this.panel = panel;
    this.t = t;
    this.changed = new vscode.EventEmitter();
    this.onDidChangeFile = this.changed.event;
  }

  async call(op, uri, data) {
    const p = await this.panel();
    let out;
    try {
      out = await p.op("term_fs", { fs_op: op, path: uri.path, data });
    } catch (e) {
      out = { ok: false, error: String(e.message || e) };   // "not turned on", "locked"
    }
    if (!out.ok) {
      if (out.error === "notfound") throw vscode.FileSystemError.FileNotFound(uri);
      if (out.error === "dir") throw vscode.FileSystemError.FileIsADirectory(uri);
      if (out.error === "not turned on") throw vscode.FileSystemError.Unavailable(this.t("Turn on Emkay Terminal first."));
      if (out.error === "locked") throw vscode.FileSystemError.NoPermissions(this.t("Emkay's settings are locked – unlock them in the Emkay panel."));
      throw vscode.FileSystemError.NoPermissions(String(out.error));
    }
    return out;
  }

  watch() { return new vscode.Disposable(() => {}); }

  async stat(uri) {
    // The root is always a folder: answered at once, without Emkay. Adding emkay-live:/ to the
    // workspace (Browse Emkay's files) restarts the extensions and the Emkay panel, and VS Code
    // gives up on the folder ("Unable to resolve workspace folder") long before a fresh Emkay is
    // ready – its contents can wait for Emkay, the folder can't.
    if (uri.path === "/" || uri.path === "") return { type: vscode.FileType.Directory, ctime: 0, mtime: 0, size: 0 };
    const s = await this.call("stat", uri);
    return { type: s.dir ? vscode.FileType.Directory : vscode.FileType.File, ctime: s.mtime, mtime: s.mtime, size: s.size };
  }

  async readDirectory(uri) {
    const s = await this.call("list", uri);
    return s.entries.map(([name, dir]) => [name, dir ? vscode.FileType.Directory : vscode.FileType.File]);
  }

  async readFile(uri) { return fromB64((await this.call("read", uri)).data); }

  async writeFile(uri, content) {
    await this.checkJson(uri, content);
    const out = await this.call("write", uri, toB64(content));
    this.changed.fire([{ type: vscode.FileChangeType.Changed, uri }]);
    if (out.skill) this.offerReload(out.skill);
  }

  /**
   * mycroft.conf and other JSON are checked before they are saved, as nano does (terminal#38):
   * a broken one is only written when you say so. Whole-line // comments are allowed, as
   * OpenVoiceOS reads mycroft.conf.
   */
  async checkJson(uri, content) {
    const name = uri.path.split("/").pop();
    const text = new TextDecoder().decode(content);
    const json = name.endsWith(".json") || (name.endsWith(".conf") && /^\s*(\{|\/\/)/.test(text));
    if (!json) return;
    try {
      JSON.parse(text.split("\n").map((l) => (l.trimStart().startsWith("//") ? "" : l)).join("\n"));
    } catch (e) {
      const t = this.t;
      const yes = t("Save anyway");
      const pick = await vscode.window.showWarningMessage(t("{0} isn't valid JSON: {1}. Save it anyway?", name, String(e.message)),
        { modal: true }, yes);
      if (pick !== yes) throw vscode.FileSystemError.NoPermissions(t("Not saved – {0} isn't valid JSON.", name));
    }
  }

  async createDirectory(uri) { await this.call("mkdir", uri); }

  async delete(uri) {
    await this.call("delete", uri);
    this.changed.fire([{ type: vscode.FileChangeType.Deleted, uri }]);
  }

  async rename(from, to) { await this.call("rename", from, to.path); }

  /** Saved in a skill: reload it in the Emkay terminal, so the difference is heard at once. */
  async offerReload(skill) {
    const t = this.t;
    const yes = t("Reload it");
    const pick = await vscode.window.showInformationMessage(t("Saved in Emkay. Reload {0} to hear the difference?", skill), yes);
    if (pick !== yes) return;
    runInTerminal(`emkay skills reload ${skill}`);
  }
}

/**
 * file:line in an Emkay terminal – a traceback's File "…", line N, or path:line from ologs and
 * grep – opens the place: in the workspace when the file is there (your skill), otherwise
 * Emkay's own file (emkay-live:).
 */
const LINKS = [
  /File "(\/[^"]+)", line (\d+)/g,
  /((?:\/[\w.@+-]+)+\.[A-Za-z0-9]+):(\d+)(?::\d+)?/g,
];

class Links {
  provideTerminalLinks(context) {
    if (context.terminal.name !== "Emkay Terminal") return [];
    const out = [];
    for (const re of LINKS) {
      for (const m of context.line.matchAll(re)) {
        if (out.some((l) => m.index < l.startIndex + l.length && l.startIndex < m.index + m[0].length)) continue;
        out.push({ startIndex: m.index, length: m[0].length, tooltip: m[1], path: m[1], line: Number(m[2]) });
      }
    }
    return out;
  }

  async handleTerminalLink(link) {
    const uri = (await inWorkspace(link.path)) || vscode.Uri.from({ scheme: SCHEME, path: link.path });
    const at = new vscode.Position(Math.max(0, link.line - 1), 0);
    await vscode.window.showTextDocument(uri, { selection: new vscode.Range(at, at) });
  }
}

/** The same file in the workspace, if it is there: site-packages/<pkg>/… or /opt/emkay/skills/<id>/…. */
async function inWorkspace(path) {
  if (!vscode.workspace.workspaceFolders?.length) return null;
  const parts = path.split("/");
  let tail = null;
  const sp = parts.lastIndexOf("site-packages");
  if (sp >= 0 && parts.length > sp + 2) tail = parts.slice(sp + 1).join("/");
  const sk = path.match(/^\/opt\/emkay\/skills\/([^/]+)\/(.+)$/);
  if (sk) tail = `${sk[1].split(".")[0].replace(/-/g, "_")}/${sk[2]}`;   // the skill's package folder, as pip names it
  if (!tail) return null;
  const found = await vscode.workspace.findFiles(`**/${tail}`, "**/{node_modules,.venv}/**", 1);
  return found[0] || null;
}

module.exports = { again, register, unzipRaw, SCHEME, runInTerminal, inWorkspace };
