// Go to definition, hover, completion and parameter hints for a skill's
// Python (#10). In vscode.dev there is no Python environment, so nothing can
// look up `from ovos_workshop.skills import OVOSSkill`. The Emkay panel next
// to the code has one – ovos-workshop and the rest, in exactly the versions
// the skill runs with – so these ask Emkay ("code" in web/dev.js), where Jedi
// answers (emkay-voice/emkay, py/emkay_mobile/code_help.py; only in a dev
// Emkay, and fetched the first time it is asked). A definition inside a
// package opens read-only, as emkay-lib:/<path in Emkay>.
//
// Without the panel (or while Emkay starts) they answer nothing – no errors,
// no popups. In VS Code on a PC with Pylance, Pylance does this already.
const vscode = require("vscode");

const t = (msg, ...args) => vscode.l10n.t(msg, ...args);
const LIB = "emkay-lib";
const WAIT = 4000;   // ms: a question Emkay doesn't answer by then gets no answer
const WARMING = 30000;   // ms: the same, while Emkay fetches Jedi

const KIND = {
  module: vscode.CompletionItemKind.Module, class: vscode.CompletionItemKind.Class,
  instance: vscode.CompletionItemKind.Variable, function: vscode.CompletionItemKind.Function,
  param: vscode.CompletionItemKind.Variable, path: vscode.CompletionItemKind.File,
  keyword: vscode.CompletionItemKind.Keyword, property: vscode.CompletionItemKind.Property,
  statement: vscode.CompletionItemKind.Variable,
};

/**
 * @param {vscode.ExtensionContext} context
 * @param {object} o
 * @param {(op: string, args: object) => Promise<any> | null} o.ask  Emkay's answer, or null without a ready panel
 * @param {() => Promise<any>} o.findSkill
 */
function register(context, { ask, findSkill }) {
  let skill = null;
  const refresh = () => findSkill().then((s) => { skill = s; }, () => {});
  refresh();
  context.subscriptions.push(vscode.workspace.onDidChangeWorkspaceFolders(refresh));

  /** The question for a place in a skill's file, or null if the file isn't the skill's. */
  async function question(doc, pos, op) {
    if (!skill || !doc.uri.toString().startsWith(skill.folder.toString() + "/")) await refresh();
    if (!skill || !doc.uri.toString().startsWith(skill.folder.toString() + "/")) return null;
    const path = doc.uri.path.slice(skill.folder.path.length + 1);
    return { op, skillId: skill.skillId, path, source: doc.getText(), line: pos.line + 1, column: pos.character };
  }

  let warmed = null;   // the first question: Emkay fetches Jedi for it (a few seconds)
  async function answer(request) {
    if (!request) return null;
    const p = ask("code", { request });
    if (!p) return null;
    try {
      return await Promise.race([p, new Promise((r) => setTimeout(() => r(null), warmed ? WAIT : WARMING))]);
    } catch { return null; }   // an Emkay without "code", or Jedi confused by a half-typed line
  }

  /** Each time an Emkay is up: fetch Jedi now, so the first real question is answered at once. */
  function warm() {
    warmed = null;
    const p = ask("code", { request: { op: "complete", source: "import os\nos.", line: 2, column: 3 } });
    if (p) warmed = p.then(() => true, () => true);
  }

  /** Where Emkay says something is: the skill's own file, or a package's, read-only. */
  function locationOf(w) {
    const mine = skill && w.path.match(/\/emkay-dev\/skills\/([^/]+)\/(.+)$/);
    const uri = mine && mine[1] === skill.skillId
      ? vscode.Uri.joinPath(skill.folder, ...mine[2].split("/"))
      : vscode.Uri.from({ scheme: LIB, path: w.path });
    return new vscode.Location(uri, new vscode.Position(Math.max(0, w.line - 1), w.column || 0));
  }

  const py = { language: "python" };
  context.subscriptions.push(
    vscode.workspace.registerTextDocumentContentProvider(LIB, {
      async provideTextDocumentContent(uri) {
        const text = await answer({ op: "source", path: uri.path });
        return typeof text === "string" ? text : `# ${uri.path}\n# ${t("Start Emkay to see this file.")}\n`;
      },
    }),
    vscode.languages.registerDefinitionProvider(py, {
      async provideDefinition(doc, pos) {
        const found = await answer(await question(doc, pos, "definition"));
        return Array.isArray(found) ? found.map(locationOf) : null;
      },
    }),
    vscode.languages.registerHoverProvider(py, {
      async provideHover(doc, pos) {
        const found = await answer(await question(doc, pos, "hover"));
        if (!Array.isArray(found) || !found.length) return null;
        const md = new vscode.MarkdownString();
        for (const h of found) {
          const [first, ...rest] = (h.doc || "").split("\n");
          md.appendCodeblock(first && /\(|^\w+$/.test(first) ? first : `${h.type} ${h.full_name}`, "python");
          if (rest.join("\n").trim()) md.appendText(rest.join("\n").trim() + "\n");
        }
        return new vscode.Hover(md);
      },
    }),
    vscode.languages.registerCompletionItemProvider(py, {
      async provideCompletionItems(doc, pos) {
        const found = await answer(await question(doc, pos, "complete"));
        if (!Array.isArray(found)) return null;
        return found.map((c, i) => {
          const item = new vscode.CompletionItem({ label: c.name, description: c.module || undefined }, KIND[c.type] ?? vscode.CompletionItemKind.Text);
          item.sortText = String(i).padStart(4, "0");
          return item;
        });
      },
    }, "."),
    vscode.languages.registerSignatureHelpProvider(py, {
      async provideSignatureHelp(doc, pos) {
        const found = await answer(await question(doc, pos, "signature"));
        if (!Array.isArray(found) || !found.length) return null;
        const help = new vscode.SignatureHelp();
        help.signatures = found.map((s) => {
          const info = new vscode.SignatureInformation(`${s.name}(${s.params.join(", ")})`,
            new vscode.MarkdownString().appendText((s.doc || "").split("\n").slice(1).join("\n").trim()));
          info.parameters = s.params.map((p) => new vscode.ParameterInformation(p));
          return info;
        });
        help.activeSignature = 0;
        help.activeParameter = found[0].index ?? 0;
        return help;
      },
    }, "(", ","),
  );
  return warm;
}

module.exports = { register };
