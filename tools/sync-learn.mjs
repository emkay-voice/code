// vendor/learn-runner.js = emkay-voice/blocks' learn/runner.js, the Code Teacher's test runner –
// one runner for Emkay Blocks and Emkay Code. Edit it in Blocks, then copy it here:
//
//   node tools/sync-learn.mjs ../emkay-blocks      (a clone of emkay-voice/blocks)
import fs from "fs";

const blocks = process.argv[2] || "../emkay-blocks";
const src = fs.readFileSync(`${blocks}/learn/runner.js`, "utf8");
const head = "// A copy of emkay-voice/blocks learn/runner.js (tools/sync-learn.mjs) – edit it there.\n";
fs.writeFileSync(new URL("../vendor/learn-runner.js", import.meta.url), head + src);
console.log(`vendor/learn-runner.js from ${blocks}/learn/runner.js`);
