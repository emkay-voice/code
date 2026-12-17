// One file for VS Code: dist/extension.js = template.js + extension.js.
//
// A web extension (vscode.dev, github.dev) runs as one script in a web worker
// and cannot require() its own other files, so the two are put in one file,
// each in its own function scope, with a require() that knows "./template.js"
// and hands everything else ("vscode") to the real one.
//
//   node tools/build.mjs
import fs from "fs";

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const wrap = (name, src) => `  ${JSON.stringify(name)}: function (module, exports, require) {\n${src}\n  },`;
const out = `// Built by tools/build.mjs from extension.js and template.js – edit those.
"use strict";
(function () {
const outerRequire = typeof require === "function" ? require : undefined;
const sources = {
${wrap("./vendor/qrcode.js", read("vendor/qrcode.js"))}
${wrap("./template.js", read("template.js"))}
${wrap("./skillfiles.js", read("skillfiles.js"))}
${wrap("./codehelp.js", read("codehelp.js"))}
${wrap("./facehelp.js", read("facehelp.js"))}
${wrap("./facepacks.js", read("facepacks.js"))}
${wrap("./debugadapter.js", read("debugadapter.js"))}
${wrap("./emkayhouse.js", read("emkayhouse.js"))}
${wrap("./vendor/learn-runner.js", read("vendor/learn-runner.js"))}
${wrap("./codelearn.js", read("codelearn.js"))}
${wrap("./terminal.js", read("terminal.js"))}
${wrap("./emkayfiles.js", read("emkayfiles.js"))}
${wrap("./extension.js", read("extension.js"))}
};
const cache = {};
function localRequire(name) {
  if (!(name in sources)) return outerRequire(name);
  if (!cache[name]) {
    const module = { exports: {} };
    cache[name] = module;
    sources[name](module, module.exports, localRequire);
  }
  return cache[name].exports;
}
module.exports = localRequire("./extension.js");
})();
`;
// Every "./" file a bundled file require()s must be bundled too – the browser
// can't fetch it (Emkay Code 0.10.0 missed terminal.js and emkayfiles.js).
const bundled = [...out.matchAll(/^  "(\.\/[^"]+)": function/gm)].map((m) => m[1]);
for (const f of bundled) {
  for (const [, dep] of read(f.slice(2)).matchAll(/require\("(\.\/[^"]+)"\)/g)) {
    if (!bundled.includes(dep)) throw new Error(`${f} requires ${dep}, which tools/build.mjs doesn't bundle`);
  }
}
fs.mkdirSync(new URL("../dist", import.meta.url), { recursive: true });
fs.writeFileSync(new URL("../dist/extension.js", import.meta.url), out);
console.log(`dist/extension.js: ${out.length} bytes`);
