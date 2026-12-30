// Debug the skill in Emkay (#13): breakpoints, stepping, variables and watch
// for a skill running in the Emkay panel – in vscode.dev as on a PC. Also in a
// package Emkay runs (F12 opens its file, emkay-lib:/…): a bug isn't always the skill's.
//
// A debug adapter inside the extension (DebugAdapterInlineImplementation, so
// it runs in the browser too) speaks VS Code's Debug Adapter Protocol on one
// side and Emkay's "debug" order on the other (web/dev.js; the debugger
// itself is py/emkay_mobile/debugger.py in emkay-voice/emkay, only in a dev
// Emkay). Emkay tells when the skill stopped ("debug" events, forwarded here
// by onEvent). Pausing needs JSPI in the browser (Chrome, Edge; newer
// Firefox and Safari); without it Emkay passes breakpoints and says so.
const vscode = require("vscode");

const t = (msg, ...args) => vscode.l10n.t(msg, ...args);
const THREAD = 1;
const LIB = "emkay-lib";

class EmkayDebugSession {
  /**
   * @param {object} o
   * @param {(op: string, args: object) => Promise<any>} o.op  an order to Emkay (starts it if needed)
   * @param {() => Promise<any>} o.findSkill
   * @param {() => Promise<void>} o.run  load the skill into Emkay
   * @param {(fn: (ev: object) => void) => () => void} o.onEvent  Emkay's debug events
   */
  constructor(o) {
    this.o = o;
    this.seq = 1;
    this.emitter = new vscode.EventEmitter();
    this.onDidSendMessage = this.emitter.event;
    this.skill = null;
    this.off = o.onEvent((ev) => this.onEmkay(ev));
  }

  send(msg) { this.emitter.fire({ seq: this.seq++, ...msg }); }
  reply(req, body = {}, ok = true, message) {
    this.send({ type: "response", request_seq: req.seq, command: req.command, success: ok, body, message });
  }
  event(event, body = {}) { this.send({ type: "event", event, body }); }
  debug(op, args = {}) { return this.o.op("debug", { request: { op, skillId: this.skill?.skillId, ...args } }); }

  /** The skill-relative path of an editor file, or null if it isn't the skill's. */
  rel(source) {
    if (!this.skill || !source?.path) return null;
    const uri = /^[a-z][\w+.-]*:/i.test(source.path) && !/^[a-z]:\\/i.test(source.path)
      ? vscode.Uri.parse(source.path) : vscode.Uri.file(source.path);
    const base = this.skill.folder.toString() + "/";
    return uri.toString().startsWith(base) ? uri.toString().slice(base.length).split("/").map(decodeURIComponent).join("/") : null;
  }

  /** The path in Emkay of a package's file (emkay-lib:/…), or null. */
  lib(source) {
    if (!source?.path?.startsWith(LIB + ":")) return null;
    return vscode.Uri.parse(source.path).path;
  }

  /** An Emkay path as a source for the editor: the skill's own file, or a package's, read-only. */
  source(path) {
    const mine = path.match(/\/emkay-dev\/skills\/([^/]+)\/(.+)$/);
    if (mine && this.skill && mine[1] === this.skill.skillId) {
      const uri = vscode.Uri.joinPath(this.skill.folder, ...mine[2].split("/"));
      return { name: mine[2].split("/").pop(), path: uri.scheme === "file" ? uri.fsPath : uri.toString() };
    }
    return { name: path.split("/").pop(), path: vscode.Uri.from({ scheme: LIB, path }).toString(), presentationHint: "deemphasize" };
  }

  onEmkay(ev) {
    if (ev.event === "stopped") this.event("stopped", { reason: ev.reason === "breakpoint" ? "breakpoint" : "step", threadId: THREAD, allThreadsStopped: true });
    else if (ev.event === "continued") this.event("continued", { threadId: THREAD, allThreadsContinued: true });
    else if (ev.event === "passed") this.event("output", { category: "console", output: `⚠ ${ev.why} (${ev.path.split("/").pop()}:${ev.line})\n` });
  }

  async handleMessage(req) {
    if (req.type !== "request") return;
    try {
      switch (req.command) {
        case "initialize":
          this.reply(req, { supportsConfigurationDoneRequest: true, supportsEvaluateForHovers: true });
          break;
        case "launch": {
          this.skill = await this.o.findSkill();
          if (!this.skill) throw new Error(t("Open a skill first."));
          await this.o.run();
          const started = await this.debug("start");
          if (!started.pausable) {
            this.event("output", { category: "important", output: t("This browser can't pause Emkay (it needs JSPI: Chrome or Edge, or a newer Firefox or Safari). Breakpoints are passed and noted; Emkay: Evaluate in the skill… still works.") + "\n" });
          }
          this.reply(req);
          this.event("initialized");
          break;
        }
        case "setBreakpoints": {
          const lines = (req.arguments.breakpoints || []).map((b) => b.line);
          const rel = this.rel(req.arguments.source) || this.lib(req.arguments.source);
          if (!rel) {
            this.reply(req, { breakpoints: lines.map((line) => ({ verified: false, line, message: t("Only the skill's files, and the files of packages Emkay runs, can stop in Emkay.") })) });
            break;
          }
          await this.debug("setBreakpoints", { path: rel, lines });
          this.reply(req, { breakpoints: lines.map((line) => ({ verified: true, line })) });
          break;
        }
        case "configurationDone":
          this.reply(req);
          this.event("output", { category: "console", output: t("Say or type something to the skill – it stops at your breakpoints.") + "\n" });
          break;
        case "threads":
          this.reply(req, { threads: [{ id: THREAD, name: "Emkay" }] });
          break;
        case "stackTrace": {
          const frames = (await this.debug("stackTrace")) || [];
          this.reply(req, {
            stackFrames: frames.map((f) => ({ id: f.id, name: f.name, line: f.line, column: 1, source: this.source(f.path),
              presentationHint: f.mine ? "normal" : "subtle" })),
            totalFrames: frames.length,
          });
          break;
        }
        case "scopes": {
          const scopes = (await this.debug("scopes", { frameId: req.arguments.frameId })) || [];
          this.reply(req, { scopes: scopes.map((s) => ({ name: s.name === "Locals" ? t("Locals") : t("Globals"), variablesReference: s.ref, expensive: s.name !== "Locals" })) });
          break;
        }
        case "variables": {
          const vars = (await this.debug("variables", { ref: req.arguments.variablesReference })) || [];
          this.reply(req, { variables: vars.map((v) => ({ name: v.name, value: v.value, type: v.type, variablesReference: v.ref })) });
          break;
        }
        case "evaluate": {
          const v = await this.debug("evaluate", { frameId: req.arguments.frameId, expression: req.arguments.expression });
          this.reply(req, { result: v.value, type: v.type, variablesReference: v.ref });
          break;
        }
        case "continue": await this.debug("continue"); this.reply(req, { allThreadsContinued: true }); break;
        case "next": await this.debug("next"); this.reply(req); break;
        case "stepIn": await this.debug("stepIn"); this.reply(req); break;
        case "stepOut": await this.debug("stepOut"); this.reply(req); break;
        case "pause":
          this.reply(req, {}, false, t("Set a breakpoint – Emkay stops there."));
          break;
        case "disconnect":
        case "terminate":
          await this.debug("stop").catch(() => {});
          this.reply(req);
          if (req.command === "terminate") this.event("terminated");
          break;
        default:
          this.reply(req, {}, false, `not supported: ${req.command}`);
      }
    } catch (e) {
      this.reply(req, {}, false, String(e?.message || e));
      if (req.command === "launch") this.event("terminated");
    }
  }

  dispose() {
    this.off?.();
    this.emitter.dispose();
  }
}

/**
 * Turn it on: the "emkay" debugger, and Emkay: Debug the skill in Emkay /
 * Emkay: Evaluate in the skill… .
 */
function register(context, o) {
  context.subscriptions.push(
    vscode.debug.registerDebugAdapterDescriptorFactory("emkay", {
      createDebugAdapterDescriptor: () => new vscode.DebugAdapterInlineImplementation(new EmkayDebugSession(o)),
    }),
    vscode.debug.registerDebugConfigurationProvider("emkay", {
      // F5 without a launch.json: debug the skill in Emkay
      resolveDebugConfiguration: (folder, config) => (config.type ? config
        : { type: "emkay", request: "launch", name: t("Debug the skill in Emkay") }),
    }),
    vscode.commands.registerCommand("emkay.debug", () =>
      vscode.debug.startDebugging(vscode.workspace.workspaceFolders?.[0], { type: "emkay", request: "launch", name: t("Debug the skill in Emkay") })),
    vscode.commands.registerCommand("emkay.evaluate", async () => {
      const expression = await vscode.window.showInputBox({
        title: t("Evaluate in the skill"), prompt: t("A Python expression – self is your running skill, e.g. self.settings"),
        value: "self.settings", ignoreFocusOut: true,
      });
      if (!expression) return;
      const skill = await o.findSkill();
      try {
        const v = await o.op("debug", { request: { op: "evaluate", skillId: skill?.skillId, expression } });
        o.out(`» ${expression}\n${v.value}`);
      } catch (e) {
        o.out(`» ${expression}\n✗ ${e.message || e}`);
      }
    }),
  );
}

module.exports = { register, EmkayDebugSession };
