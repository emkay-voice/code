// Emkay's face and pages in a skill's code (#38): completion for the names
// the screen knows – the expressions of `ovos.face.expression`, the parts of
// `ovos.face.set` – and for the blocks of a page as data (`ovos-page/1`, shown
// as `SYSTEM_page`), in Python and in a page's own JSON (gui/web/<Page>.json).
// A hover on the message names says what they do.
//
// The names are ovos-gui-web's (emkay-voice/ovos-gui-web: src/face/spec.ts,
// docs/PAGES.md) – the screen in Emkay since emkay-voice/emkay#369.
const vscode = require("vscode");

const t = (msg, ...args) => vscode.l10n.t(msg, ...args);

const EXPRESSIONS = ["happy", "sad", "surprised", "laughing", "proud", "wink", "loving", "singing", "shy", "skeptical",
  "confused", "thinking", "pondering", "working", "almost", "sleepy", "yawning", "tired", "panting", "dizzy",
  "cross-eyed", "eye-roll", "crazy", "evil", "blink", "waiting", "look-left", "look-right", "look-up", "look-down",
  "glance-left", "glance-right", "glance-up", "glance-down", "neutral", "rest"];
const FACE = {
  preset: ["emkay", "visage", "mark1", "robot", "buddy", "pod", "camera", "orbit", "led", "scanner", "retro", "hybrid"],
  eyes: ["lens", "block", "visor", "aperture", "mono", "oval", "pixel", "dot", "mark1-ring"],
  mouth: ["outline", "solid", "mark1-matrix", "waveform", "bars", "grille", "orb", "none"],
  mouthSize: ["regular", "large"],
  colours: ["visage", "ember", "mint", "rose", "ice", "mark1"],
};
const PAGE_BLOCKS = ["heading", "text", "markdown", "big", "image", "list", "chips", "row", "column", "buttons", "button", "spacer"];

/** The key whose string value the cursor is in – "name" in `{"name": "ha|` – and the text near it. */
function where(doc, pos) {
  const line = doc.lineAt(pos.line).text.slice(0, pos.character);
  const m = /["']([A-Za-z]+)["']\s*:\s*["'][\w-]*$/.exec(line);
  const near = doc.getText(new vscode.Range(Math.max(0, pos.line - 30), 0, pos.line + 1, 0));
  return { key: m ? m[1] : null, near };
}

function items(names, kind, detail) {
  return names.map((n, i) => {
    const item = new vscode.CompletionItem(n, kind);
    item.detail = detail;
    item.sortText = String(i).padStart(3, "0");
    return item;
  });
}

const MD = "The text as markdown – headings, lists, tables, links and pictures – drawn safely, never as HTML (ovos-gui-web)";

class FaceAndPage {
  provideCompletionItems(doc, pos) {
    const w = where(doc, pos);
    if (!w.key) return [];
    const face = /ovos\.face\.|visage\.face\./.test(w.near);
    const page = /ovos-page\/1|SYSTEM_page/.test(w.near) || /[\\/]gui[\\/]web[\\/][^\\/]+\.json$/.test(doc.fileName);
    if (face && w.key === "name") return items(EXPRESSIONS, vscode.CompletionItemKind.EnumMember, t("An expression on Emkay's face (ovos.face.expression)"));
    if (face && FACE[w.key]) return items(FACE[w.key], vscode.CompletionItemKind.EnumMember, `ovos.face.set – ${w.key}`);
    if (page && w.key === "type") return items(PAGE_BLOCKS, vscode.CompletionItemKind.Struct, t("A block on a page (ovos-page/1)"));
    // SYSTEM_text's "format" (emkay-voice/ovos-gui-web#2); a markdown part on a page has its own type
    if (w.key === "format" && /SYSTEM_text|show_text/.test(w.near)) return items(["markdown"], vscode.CompletionItemKind.EnumMember, t(MD));
    return [];
  }
}

const HOVERS = {
  "ovos.face.expression": () => t("An expression on Emkay's face for a while: {\"name\": \"happy\", \"seconds\": 3}, or several in a row: {\"steps\": [{\"name\": \"look-up\", \"seconds\": 0.5}, {\"name\": \"wink\"}]}. A face without expressive eyes shows the nearest it has."),
  "ovos.face.set": () => t("Change Emkay's face: preset, eyes, mouth, mouthSize and colours (a colourway or #RRGGBB tokens), or a whole face pack as {\"pack\": {…ovos-face/1…}}. Emkay keeps it for the next start, so put the old face back when the skill is done (ovos.face.get answers with ovos.face.state)."),
  "SYSTEM_page": () => t("A page of the skill's own, as data: self.gui[\"page\"] is an ovos-page/1 tree – heading, text, big, image, list, chips, row, buttons – bound to the other values in self.gui with {{key}}. It runs no code. A screen that doesn't know pages shows the title and the text."),
};
HOVERS["ovos-page/1"] = HOVERS.SYSTEM_page;

class FaceAndPageHover {
  provideHover(doc, pos) {
    const range = doc.getWordRangeAtPosition(pos, /[\w./-]+/);
    if (!range) return null;
    const word = doc.getText(range);
    const say = HOVERS[word];
    return say ? new vscode.Hover(new vscode.MarkdownString().appendText(say()), range) : null;
  }
}

/** Register the completion and the hover for Python and a page's JSON. */
function register(context) {
  const where = [{ language: "python" }, { language: "json", pattern: "**/gui/web/*.json" }];
  context.subscriptions.push(vscode.languages.registerCompletionItemProvider(where, new FaceAndPage(), "\"", "'"));
  context.subscriptions.push(vscode.languages.registerHoverProvider(where, new FaceAndPageHover()));
}

module.exports = { register, EXPRESSIONS, FACE, PAGE_BLOCKS };
