// Emkay Home from Emkay Code: Connect to your Emkay Home (emkay-voice/code).
//
// Emkay: Connect to your Emkay Home… asks for the house's address and opens
// its page (#/code) in the browser. You sign in and allow it; the house makes
// a one-time code for an "Emkay Code" client (listed with your Emkays – remove
// it there and the access is gone) and sends the browser back to VS Code with
// the code, the house's address and its certificate's fingerprint. Code trades
// the code for a key over https itself (the key is never in an address), and
// keeps the key in VS Code's secret storage.
//
// Then, with that key:
//   - the house's names (rooms, devices, scenes) for the editor;
//   - while a skill is tried in Emkay's panel, the home's questions on its bus
//     (ovos.home.find, set …, from ovos-PHAL-plugin-home's helpers) go to the
//     house and its answers come back; what happens in the home (a door
//     opens) comes onto the panel's bus as it happens (web/dev.js house ops);
//   - Emkay: Send the skill to the house puts the skill in the house's OVOS.
//
// The house has its own certificate authority. On a PC (Node) Code fetches
// the house's root certificate, checks it against the fingerprint the house
// page gave, and trusts only that for the house. In the browser (vscode.dev)
// the browser must trust the house already (the house's welcome page shows how).
const vscode = require("vscode");

const STATE = "emkay.house";          // {url, ca, name} in globalState
const SECRET = "emkay.house.key";     // the key, in VS Code's secret storage
const PENDING = "emkay.house.pending"; // {url, at}: what Connect is waiting for

const t = (msg, ...args) => vscode.l10n.t(msg, ...args);

let ctx = null;
let key = null;
let caPem = null;        // the house's root, checked (PC)
let following = null;    // {stop()} – the house's events
const changed = new vscode.EventEmitter();
const eventsTo = new Set();   // who hears the home's events

function nodeHttps() {
  try {
    if (typeof process === "object" && process.versions && process.versions.node) return require("https");
  } catch {}
  return null;
}

function info() { return (ctx && ctx.globalState.get(STATE)) || null; }
function connected() { return !!(info() && key); }

// ---------------------------------------------------------------- requests

/** sha-256 of a PEM certificate's DER, as the house shows it (AA:BB:…). */
async function fingerprint(pem) {
  const body = pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", der));
  return [...hash].map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(":");
}

/** One request with Node's https; `ca` null: not verified (only to fetch the root, which is then checked). */
function nodeRequest(https, url, { method = "GET", headers = {}, body, ca, stream } = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = https.request({
      method, hostname: u.hostname, port: u.port || 443, path: u.pathname + u.search, headers,
      ...(ca ? { ca } : { rejectUnauthorized: false }),
      timeout: stream ? 0 : 15000,
    }, (res) => {
      if (stream) return resolve({ status: res.statusCode, res, req });
      const parts = [];
      res.on("data", (c) => parts.push(c));
      res.on("end", () => resolve({ status: res.statusCode, text: Buffer.concat(parts).toString("utf8") }));
    });
    req.on("error", reject);
    req.on("timeout", () => req.destroy(new Error("timeout")));
    if (body) req.write(body);
    req.end();
  });
}

/** The house's root certificate, checked against the fingerprint the house page gave. */
async function houseCa(url, fp) {
  const https = nodeHttps();
  if (!https) return null;
  if (caPem) return caPem;
  const r = await nodeRequest(https, new URL("/ca.crt", url).toString());
  const pem = r.status === 200 ? r.text : "";
  if (!pem.includes("BEGIN CERTIFICATE") || !fp || (await fingerprint(pem)) !== fp) {
    throw new Error(t("The house's certificate is not the one its page showed."));
  }
  caPem = pem;
  return pem;
}

/** A request to the house: its JSON answer. */
async function request(path, { method = "GET", body, url = info() && info().url, fp = info() && info().ca, auth = key } = {}) {
  if (!url) throw new Error(t("Emkay Code is not connected to an Emkay Home."));
  const full = new URL(path, url).toString();
  const headers = { ...(auth ? { Authorization: `Bearer ${auth}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) };
  const data = body ? JSON.stringify(body) : undefined;
  const https = nodeHttps();
  let status, text;
  if (https) {
    const ca = await houseCa(url, fp);
    ({ status, text } = await nodeRequest(https, full, { method, headers, body: data, ca }));
  } else {
    const r = await fetch(full, { method, headers, body: data, cache: "no-store" });
    status = r.status;
    text = await r.text();
  }
  if (status === 401 || status === 403) {
    const e = new Error(t("The house said no – the access may have been removed on the house page."));
    e.status = status;
    throw e;
  }
  if (status < 200 || status >= 300) throw Object.assign(new Error(`${status}`), { status });
  return text ? JSON.parse(text) : {};
}

// ------------------------------------------------------------- the events

/** Follow the house's /api/home/events while connected and someone listens. */
function follow() {
  if (following || !connected() || !eventsTo.size) return;
  let stopped = false, req = null, reader = null, wait = 2000;
  const handle = (chunk, rest) => {
    let buf = rest + chunk, i;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const block = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const line = block.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("");
      if (line) {
        try {
          const ev = JSON.parse(line);
          for (const fn of eventsTo) fn(ev);
        } catch {}
      }
    }
    return buf;
  };
  const again = () => { if (!stopped) setTimeout(go, wait = Math.min(wait * 2, 60000)); };
  async function go() {
    if (stopped || !connected()) return;
    const url = new URL("/api/home/events", info().url).toString();
    const headers = { Authorization: `Bearer ${key}`, Accept: "text/event-stream" };
    try {
      const https = nodeHttps();
      if (https) {
        const r = await nodeRequest(https, url, { headers, ca: await houseCa(info().url, info().ca), stream: true });
        req = r.req;
        if (r.status !== 200) { r.res.resume(); return again(); }
        wait = 2000;
        let rest = "";
        r.res.setEncoding("utf8");
        r.res.on("data", (c) => { rest = handle(c, rest); });
        r.res.on("end", again);
        r.res.on("error", again);
      } else {
        const ac = new AbortController();
        req = { destroy: () => ac.abort() };
        const r = await fetch(url, { headers, signal: ac.signal, cache: "no-store" });
        if (!r.ok || !r.body) return again();
        wait = 2000;
        reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
        let rest = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          rest = handle(value, rest);
        }
        again();
      }
    } catch { again(); }
  }
  following = { stop() { stopped = true; try { req && req.destroy(); } catch {} } };
  go();
}

function unfollow() {
  if (following) following.stop();
  following = null;
}

/** fn(event {type, data}) for what happens in the home; returns a way to stop. */
function onEvent(fn) {
  eventsTo.add(fn);
  follow();
  return () => { eventsTo.delete(fn); if (!eventsTo.size) unfollow(); };
}

// ---------------------------------------------------------- connecting

async function connect() {
  const before = info();
  const url = await vscode.window.showInputBox({
    title: t("Connect to your Emkay Home"),
    prompt: t("The address of your Emkay Home, as you open its page (e.g. https://192.168.1.20)"),
    value: before ? before.url : "https://",
    validateInput: (v) => { try { return new URL(v).protocol === "https:" ? null : t("An https:// address"); } catch { return t("An https:// address"); } },
  });
  if (!url) return;
  const base = new URL(url).origin;
  await ctx.globalState.update(PENDING, { url: base, at: Date.now() });
  const back = await vscode.env.asExternalUri(vscode.Uri.parse(`${vscode.env.uriScheme}://emkay-voice.emkay-code/house`));
  const page = `${base}/#/code?cb=${encodeURIComponent(back.toString(true))}`;
  await vscode.env.openExternal(vscode.Uri.parse(page, true));
  vscode.window.showInformationMessage(t("Sign in on the house's page and choose Allow – then you are back here."));
}

/** The way back from the house's page: ?code&house&ca. */
async function fromHouse(uri) {
  const q = new URLSearchParams(uri.query);
  const pending = ctx.globalState.get(PENDING);
  let house = "";
  try { house = new URL(q.get("house") || "").origin; } catch {}
  // only what Connect is waiting for (10 minutes), from the house it asked
  if (!pending || Date.now() - pending.at > 10 * 60 * 1000 || house !== pending.url) {
    vscode.window.showWarningMessage(t("An Emkay Home answered that Emkay Code didn't ask – nothing was changed."));
    return;
  }
  await ctx.globalState.update(PENDING, undefined);
  const url = pending.url, fp = q.get("ca") || "";
  try {
    caPem = null;
    const got = await request("/api/redeem", { method: "POST", body: { code: q.get("code") || "" }, url, fp, auth: null });
    if (!got.key) throw new Error(t("The house gave no key."));
    unfollow();
    key = got.key;
    await ctx.secrets.store(SECRET, key);
    const name = new URL(url).hostname;
    await ctx.globalState.update(STATE, { url, ca: fp, name });
    changed.fire();
    follow();
    vscode.window.showInformationMessage(t("Emkay Code is connected to your Emkay Home ({0}).", name));
  } catch (e) {
    caPem = null;
    vscode.window.showErrorMessage(t("Couldn't connect to the house: {0}", e.message || String(e)));
  }
}

async function disconnect() {
  if (!info()) return;
  const yes = t("Disconnect");
  const pick = await vscode.window.showWarningMessage(
    t("Disconnect Emkay Code from {0}? Remove \"Emkay Code\" from the Emkays on the house page too, to take the access back.", info().name),
    { modal: true }, yes);
  if (pick !== yes) return;
  unfollow();
  key = null;
  caPem = null;
  await ctx.secrets.delete(SECRET);
  await ctx.globalState.update(STATE, undefined);
  changed.fire();
}

// -------------------------------------------------------------- the API

/** The home's names: {rooms, devices, scenes} – null when not connected. */
async function names() {
  if (!connected()) return null;
  try { return await request("/api/home"); } catch { return null; }
}

/** A question to the home (ovos.home.find …): the plugin's answer. */
async function ask(type, data) {
  try { return await request("/api/home/bus", { method: "POST", body: { type, data } }); }
  catch (e) { return { ok: false, error: e.status === 401 || e.status === 403 ? "house_refused" : "house_unreachable" }; }
}

/** Put a skill in the house: {name, files} – files {path: text | {b64}}. */
function sendSkill(name, files) {
  return request("/api/skills", { method: "POST", body: { name, files } });
}

async function init(context) {
  ctx = context;
  context.subscriptions.push(vscode.window.registerUriHandler({
    handleUri(uri) { if (uri.path === "/house") return fromHouse(uri); },
  }));
  key = (await context.secrets.get(SECRET)) || null;
  context.subscriptions.push({ dispose: unfollow }, changed);
  changed.fire();
  follow();
}

module.exports = {
  init, connect, disconnect, connected, info, names, ask, sendSkill, onEvent,
  onDidChange: changed.event, fingerprint,
};
