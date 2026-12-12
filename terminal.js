// Emkay Terminal in VS Code (code#25): the same terminal as in Emkay's own
// panel (emkay-voice/terminal), as a VS Code terminal.
//
// A Pseudoterminal over the bridge to the Emkay next to the code (web/dev.js's
// term_* ops) – no node-pty, no process on this computer, so it works in
// vscode.dev too. What the session writes comes back as "term" messages; what
// only an editor can do for it – the clipboard, opening an address, saving a
// download, choosing files to upload – is done here.
const vscode = require("vscode");

let count = 0;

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
  context.subscriptions.push(
    vscode.window.registerTerminalProfileProvider("emkay.terminal", {
      provideTerminalProfile: () => new vscode.TerminalProfile({ name: "Emkay Terminal", pty: make(), iconPath: new vscode.ThemeIcon("terminal") }),
    }),
    vscode.commands.registerCommand("emkay.openTerminal", () => {
      vscode.window.createTerminal({ name: "Emkay Terminal", pty: make(), iconPath: new vscode.ThemeIcon("terminal") }).show();
    }),
  );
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
}

module.exports = { register };
