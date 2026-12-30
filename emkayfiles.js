// Emkay's files (code#29): the Emkay next to the code, to look around in and change – its skills,
// its settings (mycroft.conf), its data and OpenVoiceOS' own Python, and the whole file system.
//
// A tree in the Explorer over emkay-live: (terminal.js's LiveFS, read and written through the
// bridge's term_fs, the way Emkay Terminal sees the files): a save goes through the terminal's
// overlay, so it is kept, survives an update, and `emkay diff` / `emkay reset` see it. The
// workspace stays yours – Emkay's files are beside it, not in it, unless you add them yourself
// (Emkay: Browse Emkay's files).
const vscode = require("vscode");
const { SCHEME, runInTerminal, inWorkspace } = require("./terminal.js");

// one slash first: Emkay's Python is at "//lib/…", and VS Code refuses a path that starts with two
const live = (path) => vscode.Uri.from({ scheme: SCHEME, path: path.replace(/^\/+/, "/") });
const ICONS = { skills: "extensions", settings: "settings-gear", data: "database", python: "symbol-namespace", all: "root-folder" };

class Tree {
  constructor({ panel, t }) {
    this.panel = panel;
    this.t = t;
    this.changed = new vscode.EventEmitter();
    this.onDidChangeTreeData = this.changed.event;
  }

  refresh() { this.changed.fire(); }

  async getChildren(node) {
    const t = this.t;
    if (!node) {
      try {
        const p = await this.panel();
        const out = await p.op("term_fs", { fs_op: "places", path: "" });
        return (out.places || []).map(([place, path]) => ({ place, uri: live(path) }));
      } catch {
        return [];   // not turned on, or locked: the view's welcome says what to do
      }
    }
    let entries;
    try { entries = await vscode.workspace.fs.readDirectory(node.uri); } catch (e) {
      vscode.window.showWarningMessage(t("Couldn't read {0}: {1}", node.uri.path, String(e.message || e)));
      return [];
    }
    entries.sort((a, b) => ((b[1] & vscode.FileType.Directory) - (a[1] & vscode.FileType.Directory)) || a[0].localeCompare(b[0]));
    return entries.map(([name, type]) => ({
      uri: vscode.Uri.joinPath(node.uri, name),
      dir: !!(type & vscode.FileType.Directory),
      inSkills: node.place === "skills",
      skill: node.place === "skills" ? name : node.skill,
    }));
  }

  getTreeItem(n) {
    const t = this.t;
    if (n.place) {
      const label = { skills: t("Skills"), settings: t("Settings"), data: t("Data"), python: t("Python"),
        all: t("The whole file system") }[n.place];
      const item = new vscode.TreeItem(label, vscode.TreeItemCollapsibleState.Collapsed);
      item.iconPath = new vscode.ThemeIcon(ICONS[n.place] || "folder");
      item.description = n.uri.path;
      item.contextValue = "place";
      return item;
    }
    const item = new vscode.TreeItem(n.uri, n.dir ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None);
    if (!n.dir) item.command = { command: "vscode.open", title: "", arguments: [n.uri] };
    item.contextValue = n.inSkills ? "emkaySkill" : n.skill && !n.dir ? "emkaySkillFile" : n.dir ? "folder" : "file";
    return item;
  }
}

/**
 * @param {vscode.ExtensionContext} context
 * @param {object} o
 * @param {() => Promise<object>} o.panel  the Emkay panel, opened and ready (its op())
 * @param {(s: string, ...v: any[]) => string} o.t  vscode.l10n.t
 */
function register(context, { panel, t }) {
  const tree = new Tree({ panel, t });
  const reg = (id, fn) => context.subscriptions.push(vscode.commands.registerCommand(id, fn));
  context.subscriptions.push(vscode.window.createTreeView("emkay.files", { treeDataProvider: tree, showCollapseAll: true }));
  reg("emkay.files.refresh", () => tree.refresh());
  // a skill: the same as the terminal's commands, typed into the Emkay terminal so you see what happens
  reg("emkay.files.export", (n) => n?.skill && runInTerminal(`emkay export ${n.skill}`));
  reg("emkay.files.changes", (n) => n?.skill && runInTerminal(`emkay diff ${n.skill}`));
  reg("emkay.files.undo", async (n) => {
    if (!n?.skill) return;
    const yes = t("Undo");
    const pick = await vscode.window.showWarningMessage(
      t("Undo your changes to {0}? They are taken out of Emkay.", n.skill), { modal: true }, yes);
    if (pick === yes) { runInTerminal(`emkay reset ${n.skill}`); setTimeout(() => tree.refresh(), 1500); }
  });
  // a file in a skill: yours (in the workspace) beside Emkay's
  reg("emkay.files.compare", async (n) => {
    if (!n?.uri) return;
    const mine = await inWorkspace(n.uri.path);
    if (!mine) {
      vscode.window.showInformationMessage(t("This file isn't in your workspace – export the skill first."));
      return;
    }
    const name = n.uri.path.split("/").pop();
    await vscode.commands.executeCommand("vscode.diff", mine, n.uri, t("{0} – yours ↔ Emkay's", name));
  });
  // the whole of it as a folder in the Explorer – only when asked
  reg("emkay.browseFiles", () => {
    const n = vscode.workspace.workspaceFolders?.length || 0;
    if (vscode.workspace.workspaceFolders?.some((f) => f.uri.scheme === SCHEME)) return;
    vscode.workspace.updateWorkspaceFolders(n, 0, { uri: live("/"), name: "Emkay" });
  });
}

module.exports = { register };
