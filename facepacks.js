// Face packs (#38): Emkay's face is ovos-gui-web (emkay-voice/emkay#369), and a
// face is a pack – ovos-face/1, JSON that runs no code (ovos-gui-web's
// docs/FACE_PACKS.md). Here you make one, see it while you change it, and try
// it on the Emkay next to the code:
//
//   Emkay: New face pack…      faces/<name>.json in the skill (or the folder), to start from
//   Emkay: Preview the face    the face drawn next to the file by ovos-gui-web itself
//                              (media/ovos-gui-web), redrawn as you type; buttons
//                              for listening, talking and every expression
//   Try it in Emkay            ovos.face.set with the pack inline, on the panel's
//                              Emkay; Emkay's face again gives the old one back
//
// The schema (schemas/ovos-face.schema.json) gives completion and checks in the file.
const vscode = require("vscode");

const t = (msg, ...args) => vscode.l10n.t(msg, ...args);

const EXPRESSIONS = ["happy", "sad", "surprised", "laughing", "proud", "wink", "loving", "singing", "shy", "skeptical",
  "confused", "thinking", "pondering", "working", "almost", "sleepy", "yawning", "tired", "panting", "dizzy",
  "cross-eyed", "eye-roll", "crazy", "evil", "blink", "look-left", "look-right", "look-up", "look-down"];

const slug = (s) => String(s || "").toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "my-face";

/** A pack to start from: on the Emkay face's frame, Emkay's round eyes and smile, your colours. */
function starter(name, author) {
  return {
    format: "ovos-face/1",
    name: slug(name),
    title: String(name).trim(),
    author: author || "",
    license: "Apache-2.0",
    eyes: { style: "lens", expressive: true },
    mouth: { style: "outline", stroke: 21, lift: 13 },
    layout: { full: {
      eyes: [{ x: 127.5, y: 252.5, r: 87.193 }, { x: 352.5, y: 252.5, r: 87.193 }],
      mouth: { x: 240, y: 461.25, w: 312.5 },
    } },
    box: { x: 0, y: 130, w: 480, h: 470 },
    badge: { shape: "rounded", centre: [240, 310], radius: 320, corner: 120 },
    palette: { eye: "#4A9BFF", eyeDim: "#1D3E66", accent: "#4A9BFF", mouth: "#F2F2F2" },
  };
}

const isPack = (doc) => {
  if (!doc || doc.languageId !== "json") return false;
  try { return JSON.parse(doc.getText()).format === "ovos-face/1"; } catch { return /"ovos-face\/1"/.test(doc.getText()); }
};

/**
 * @param {vscode.ExtensionContext} context
 * @param {object} o
 * @param {() => Promise<{root: vscode.Uri, folder: vscode.Uri} | null>} o.findSkill
 * @param {() => vscode.Uri[]} o.roots
 * @param {(code: string) => Promise<any>} o.python  Python in the panel's Emkay (starts it if need be)
 */
function register(context, o) {
  const reg = (id, fn) => context.subscriptions.push(vscode.commands.registerCommand(id, fn));
  const previews = new Map();   // document uri -> webview panel

  reg("emkay.newFacePack", async () => {
    const name = await vscode.window.showInputBox({ title: t("Emkay: New face pack"), prompt: t("What is the face called?"), value: "Dragon" });
    if (!name || !name.trim()) return;
    const skill = await o.findSkill();
    const base = skill ? skill.folder : o.roots()[0];
    if (!base) return vscode.window.showWarningMessage(t("Open a folder first – the face pack goes in it."));
    const uri = vscode.Uri.joinPath(base, "faces", `${slug(name)}.json`);
    try {
      await vscode.workspace.fs.stat(uri);
      const over = t("Overwrite");
      if (await vscode.window.showWarningMessage(t("{0} is there already. Overwrite it?", vscode.workspace.asRelativePath(uri)), over) !== over) return;
    } catch { /* not there: good */ }
    await vscode.workspace.fs.writeFile(uri, new TextEncoder().encode(JSON.stringify(starter(name, ""), null, 1) + "\n"));
    const doc = await vscode.workspace.openTextDocument(uri);
    await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
    preview(doc);
  });

  reg("emkay.previewFace", (uri) => {
    const doc = uri ? vscode.workspace.textDocuments.find((d) => d.uri.toString() === uri.toString()) : vscode.window.activeTextEditor?.document;
    if (doc) return preview(doc);
    if (uri) return vscode.workspace.openTextDocument(uri).then(preview);
  });

  /** Put the face on the Emkay next to the code: the pack inline, and the old face kept for later. */
  async function tryIt(pack) {
    const json = JSON.stringify(JSON.stringify(pack));
    await o.python(`import json
from ovos_bus_client.message import Message
from emkay_mobile import boot as _boot
if not hasattr(_boot, "_face_before"):
    _state = _boot._bus.wait_for_response(Message("ovos.face.get"), "ovos.face.state", timeout=2)
    _cur = _state.data if _state else {}
    _boot._face_before = ({"pack": _cur["pack"]} if _cur.get("pack") else
                          {k: _cur[k] for k in ("preset", "eyes", "mouth", "mouthSize", "colours") if _cur.get(k)} or {"preset": "emkay"})
_boot._bus.emit(Message("ovos.face.set", {"pack": json.loads(${json})}))
"ok"`);
  }
  async function giveBack() {
    await o.python(`from ovos_bus_client.message import Message
from emkay_mobile import boot as _boot
_boot._bus.emit(Message("ovos.face.set", getattr(_boot, "_face_before", None) or {"preset": "emkay"}))
if hasattr(_boot, "_face_before"):
    del _boot._face_before
"ok"`);
  }

  function preview(doc) {
    const key = doc.uri.toString();
    const open = previews.get(key);
    if (open) { open.reveal(vscode.ViewColumn.Beside, true); return; }
    const media = vscode.Uri.joinPath(context.extensionUri, "media", "ovos-gui-web");
    const panel = vscode.window.createWebviewPanel("emkayFace", t("Face: {0}", doc.uri.path.split("/").pop()),
      { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
      { enableScripts: true, localResourceRoots: [media], retainContextWhenHidden: true });
    previews.set(key, panel);
    const lib = panel.webview.asWebviewUri(vscode.Uri.joinPath(media, "ovos-gui-web.js")).toString();
    panel.webview.html = page(panel.webview.cspSource, lib);
    const send = () => {
      let pack = null, error = "";
      try { pack = JSON.parse(doc.getText()); } catch (e) { error = t("The file isn't JSON yet: {0}", e.message); }
      if (pack && pack.format !== "ovos-face/1") error = t("Not a face pack: it needs \"format\": \"ovos-face/1\".");
      panel.webview.postMessage({ type: "pack", pack: error ? null : pack, error });
    };
    let timer = 0;
    const subs = [
      vscode.workspace.onDidChangeTextDocument((e) => {
        if (e.document.uri.toString() !== key) return;
        clearTimeout(timer);
        timer = setTimeout(send, 300);
      }),
      panel.webview.onDidReceiveMessage(async (m) => {
        if (m.type === "ready") send();
        if (m.type === "error") vscode.window.showWarningMessage(t("The face can't be drawn: {0}", m.message));
        try {
          if (m.type === "try") {
            const pack = JSON.parse(doc.getText());
            await tryIt(pack);
            vscode.window.setStatusBarMessage(t("Emkay has the face {0} now.", pack.title || pack.name), 4000);
          }
          if (m.type === "back") await giveBack();
        } catch (e) {
          vscode.window.showWarningMessage(t("Emkay couldn't take the face: {0}", e.message || e));
        }
      }),
    ];
    panel.onDidDispose(() => { previews.delete(key); subs.forEach((s) => s.dispose()); });
  }

  function page(csp, lib) {
    const words = {
      listen: t("Listening"), talk: t("Talking"), think: t("Thinking"), expression: t("Expression"),
      tryIt: t("Try it in Emkay"), back: t("Emkay's face again"),
    };
    const nonce = Math.random().toString(36).slice(2);
    return `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${csp} data: https:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}' ${csp};">
<style>
 body { margin: 0; padding: 12px; font: 13px var(--vscode-font-family); color: var(--vscode-foreground); }
 canvas { display: block; width: min(100%, 420px); aspect-ratio: 480 / 560; background: #000; border-radius: 14px; }
 .row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; align-items: center; }
 button, select { font: inherit; padding: 4px 10px; border-radius: 6px; border: 1px solid var(--vscode-button-border, transparent);
   background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); cursor: pointer; }
 button.main { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
 #error { color: var(--vscode-errorForeground); margin-top: 8px; white-space: pre-wrap; }
</style></head><body>
<canvas id="face"></canvas>
<div class="row">
 <button id="listen">👂 ${words.listen}</button><button id="think">💭 ${words.think}</button><button id="talk">🗣️ ${words.talk}</button>
 <select id="expr" title="${words.expression}">${EXPRESSIONS.map((x) => `<option>${x}</option>`).join("")}</select>
</div>
<div class="row"><button id="try" class="main">${words.tryIt}</button><button id="back">${words.back}</button></div>
<div id="error"></div>
<script type="module" nonce="${nonce}">
const vscode = acquireVsCodeApi();
const { buildFace, FaceController, FaceView } = await import(${JSON.stringify(lib)});
const canvas = document.getElementById("face"), error = document.getElementById("error");
const controller = new FaceController();
let view = null, last = 0;
const rest = (ms) => { clearTimeout(last); last = setTimeout(() => controller.setMode("rest"), ms); };
document.getElementById("listen").onclick = () => { controller.setMode("listening"); rest(2000); };
document.getElementById("think").onclick = () => { controller.setMode("thinking"); rest(3500); };
document.getElementById("talk").onclick = () => {
  controller.setMode("speaking");
  controller.playVisemes([["0", 0.2], ["2", 0.4], ["4", 0.55], ["1", 0.8], ["3", 1.0], ["0", 1.2], ["2", 1.4], ["4", 1.6]]);
  rest(1800);
};
document.getElementById("expr").onchange = (e) => controller.express(e.target.value, 3);
document.getElementById("try").onclick = () => vscode.postMessage({ type: "try" });
document.getElementById("back").onclick = () => vscode.postMessage({ type: "back" });
addEventListener("message", async (e) => {
  if (e.data.type !== "pack") return;
  error.textContent = e.data.error || "";
  if (!e.data.pack) return;
  try {
    const face = await buildFace({ preset: e.data.pack.name || "custom", pack: e.data.pack });
    if (!view) { view = new FaceView(canvas, controller, face); view.idleLife = false; }
    else { view.face = face; view.sync(); }
  } catch (err) {
    error.textContent = String(err.message || err);
  }
});
vscode.postMessage({ type: "ready" });
</script></body></html>`;
  }

  // the preview's button on a face pack's editor
  const mark = () => vscode.commands.executeCommand("setContext", "emkay.isFacePack", isPack(vscode.window.activeTextEditor?.document));
  context.subscriptions.push(vscode.window.onDidChangeActiveTextEditor(mark), vscode.workspace.onDidSaveTextDocument(mark));
  mark();
}

module.exports = { register, starter, slug };
