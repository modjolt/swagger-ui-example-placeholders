// Drives the built Swagger UI bundle in headless Chrome against a fixed, made-up test API
// (specs.mjs), as OpenAPI 3.0 and as Swagger 2.0, with a local server that answers the API calls,
// and reads what a person sees and what the server receives after "Try it out" and "Execute".
//
//   node placeholders.mjs shown      parameter examples are shown as placeholders, not filled in, and
//                                    are not sent; defaults are still filled in; typed values are
//                                    sent; a required path parameter must be typed            (proof)
//   node placeholders.mjs unchanged  nearby behaviour is as stock v5.36.0 (stock-dom.json): GET /authors
//                                    (no example, default, enum, array, boolean, named examples),
//                                    and GET /books + /books/{bookId} with
//                                    parameterExamplesAsPlaceholders: false                    (guard)
//   node placeholders.mjs record     writes stock-dom.json (run on stock only)
//
// Needs the bundle built into $MODJOLT_BUILD/app (the build command does that) and a Chrome in
// $CHROME (ModJolt sets it for checks).
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { oas3, swagger2, expectBooks } from "./specs.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const mode = process.argv[2];
if (!["shown", "unchanged", "record"].includes(mode)) {
  console.error("usage: node placeholders.mjs shown|unchanged|record");
  process.exit(2);
}
const ROOT = path.join(process.env.MODJOLT_BUILD || process.env.APEX_BUILD || "", "app");
if (!fs.existsSync(path.join(ROOT, "swagger-ui-bundle.js"))) {
  console.error(`no built bundle at ${ROOT} (run the build first)`);
  process.exit(2);
}
if (!process.env.CHROME) {
  console.error("CHROME is not set (ModJolt sets it for checks; to run by hand, set CHROME to a Chrome binary)");
  process.exit(2);
}
const BASELINE = path.join(HERE, "stock-dom.json");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let done = false;
const fail = (msg) => { console.error(`FAIL: ${msg}`); cleanup(); process.exit(1); };

// ---- a tiny server: the built bundle, a test page, the two specs and the API itself --------
const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Swagger UI</title>
<link rel="stylesheet" href="/swagger-ui.css"></head><body><div id="swagger-ui"></div>
<script src="/swagger-ui-bundle.js"></script><script>
const q = new URLSearchParams(location.search);
const config = { url: "/specs/" + q.get("spec") + ".json", dom_id: "#swagger-ui",
  presets: [SwaggerUIBundle.presets.apis], layout: "BaseLayout", deepLinking: false };
if (q.get("placeholders") === "off") config.parameterExamplesAsPlaceholders = false;
window.ui = SwaggerUIBundle(config);
</script></body></html>`;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".map": "application/json" };
const received = []; // API calls that reached the server: { url, tag }
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  const p = decodeURIComponent(u.pathname);
  if (p === "/check.html") { res.writeHead(200, { "content-type": "text/html" }); return res.end(PAGE); }
  if (p === "/specs/oas3.json" || p === "/specs/swagger2.json") {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify((p.includes("oas3") ? oas3 : swagger2)(origin)));
  }
  if (p.startsWith("/api/")) {
    received.push({ url: req.url, tag: req.headers["x-request-tag"] ?? null });
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify({ ok: true }));
  }
  const file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;
const host = origin.replace(/^https?:\/\//, "");

// ---- headless Chrome over the DevTools protocol ----------------------------------------
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "placeholders-chrome-"));
const chrome = spawn(process.env.CHROME, [
  // --no-sandbox: the check already runs inside the operating-system sandbox
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter", "--disable-breakpad",
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking",
  "--disable-sync", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1200,900",
  `--user-data-dir=${profile}`, "--remote-debugging-port=0", "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });
let chromeErr = "";
chrome.stderr.on("data", (d) => (chromeErr += d));
function cleanup() {
  done = true;
  try { chrome.kill("SIGKILL"); } catch {}
  try { server.close(); } catch {}
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}
process.on("exit", cleanup);
process.on("unhandledRejection", (e) => fail(String(e?.stack || e)));
process.on("uncaughtException", (e) => fail(String(e?.stack || e)));
setTimeout(() => fail("timed out"), 280_000);
chrome.on("exit", (code, sig) => { if (!done) fail(`Chrome stopped (${code ?? sig}): ${chromeErr.slice(-800)}`); });

let port;
for (let i = 0; i < 300 && !port; i++) {
  const f = path.join(profile, "DevToolsActivePort");
  if (fs.existsSync(f)) port = fs.readFileSync(f, "utf8").split("\n")[0].trim() || undefined;
  if (!port) await sleep(100);
}
if (!port) fail(`Chrome did not start: ${chromeErr.slice(-500)}`);
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = targets.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let nextId = 1;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = nextId++;
  const timer = setTimeout(() => { pending.delete(id); reject(new Error(`no answer from Chrome to ${method}`)); }, 20_000);
  pending.set(id, { resolve: (v) => { clearTimeout(timer); resolve(v); }, reject: (e) => { clearTimeout(timer); reject(e); } });
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const waitFor = async (expr, what, ms = 60_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if (await evaluate(expr)) return; } catch {}
    await sleep(200);
  }
  let state = "";
  try { state = await evaluate(`location.href + " | " + document.querySelectorAll(".opblock").length + " operations | " + (document.body.innerText || "").replace(/\\s+/g, " ").slice(0, 300)`); } catch (e) { state = String(e); }
  fail(`waited ${ms / 1000}s for ${what} (page: ${state})`);
};
const click = async (x, y) => {
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await sleep(400);
};
const clickEl = async (elExpr, what) => {
  const box = await evaluate(`(() => { const el = (${elExpr}); if (!el) return null;
    el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  if (!box) fail(`could not find ${what}`);
  await click(box.x, box.y);
};
await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false });

// helpers that run in the page: operations by method + path as shown, parameter rows by name as shown
const H = `
  const norm = (s) => (s || "").replace(/[\\s,\\u200b]+/g, " ").trim();
  const ops = () => [...document.querySelectorAll(".opblock")];
  const label = (op) => norm(op.querySelector(".opblock-summary-method")?.textContent) + " " +
    norm(op.querySelector(".opblock-summary-path")?.textContent).replace(/ /g, "");
  const findOp = (k) => ops().find((op) => label(op) === k);
  const rowOf = (op, name) => [...op.querySelectorAll(".parameters tbody > tr")].find((tr) =>
    norm(tr.querySelector(".parameter__name")?.firstChild?.textContent) === name);
  const btn = (op, text) => [...op.querySelectorAll("button")].find((b) => norm(b.textContent) === text);
`;
const jk = (s) => JSON.stringify(s);
const load = async (spec, extra = "") => {
  await send("Page.navigate", { url: `${origin}/check.html?spec=${spec}${extra}` });
  await waitFor(`(() => { ${H} return ops().length === 3; })()`, `the ${spec} operations`);
  await sleep(500);
};
const expand = async (k) => {
  await clickEl(`(() => { ${H} return findOp(${jk(k)}).querySelector(".opblock-summary-control"); })()`, `the summary of ${k}`);
  await waitFor(`(() => { ${H} const op = findOp(${jk(k)}); return op.classList.contains("is-open") && !!op.querySelector(".parameters tbody > tr"); })()`, `${k} to expand`);
  await sleep(400);
};
const tryItOut = async (k) => {
  await clickEl(`(() => { ${H} return btn(findOp(${jk(k)}), "Try it out"); })()`, `Try it out in ${k}`);
  await waitFor(`(() => { ${H} return !!btn(findOp(${jk(k)}), "Execute"); })()`, `the Execute button in ${k}`);
  await sleep(600);
};
const execute = async (k) => {
  const before = received.length;
  await clickEl(`(() => { ${H} return btn(findOp(${jk(k)}), "Execute"); })()`, `Execute in ${k}`);
  return before;
};
// the input of a parameter row: value (what would be sent), placeholder, and whether it is visible
const field = (k, name) => evaluate(`(() => { ${H}
  const tr = rowOf(findOp(${jk(k)}), ${jk(name)}); if (!tr) return { missing: "row" };
  const el = tr.querySelector(".parameters-col_description input:not([type=checkbox]), .parameters-col_description select, .parameters-col_description textarea");
  if (!el) return { missing: "input" };
  el.scrollIntoView({ block: "center" });
  const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return { tag: el.tagName.toLowerCase(), value: el.value, placeholder: el.getAttribute("placeholder"),
    shown: r.width > 0 && r.height > 0 && getComputedStyle(el).visibility === "visible", onTop: hit === el || el.contains(hit) };
})()`);
const typeInto = async (k, name, text) => {
  await clickEl(`(() => { ${H} return rowOf(findOp(${jk(k)}), ${jk(name)}).querySelector(".parameters-col_description input"); })()`, `the ${name} input`);
  await send("Input.insertText", { text });
  await sleep(800); // the input is debounced (350 ms)
};
const requestUrl = (k) => evaluate(`(() => { ${H} return findOp(${jk(k)}).querySelector(".request-url pre")?.textContent ?? null; })()`);
const norml = (s) => (s == null ? s : String(s).replaceAll(origin, "ORIGIN").replaceAll(host, "HOST"));

// ---- unchanged / record ----
const snapshotOp = async (out, key, k, { run = true } = {}) => {
  await expand(k);
  out[`${key} read-only parameters`] = norml(await evaluate(`(() => { ${H} return findOp(${jk(k)}).querySelector(".parameters-container").outerHTML; })()`));
  if (!run) return;
  await tryItOut(k);
  out[`${key} try-it-out parameters`] = norml(await evaluate(`(() => { ${H} return findOp(${jk(k)}).querySelector(".parameters-container").outerHTML; })()`));
  out[`${key} try-it-out values`] = await evaluate(`(() => { ${H}
    return [...findOp(${jk(k)}).querySelectorAll(".parameters tbody > tr")].map((tr) => norm(tr.querySelector(".parameter__name")?.firstChild?.textContent) + " = " +
      JSON.stringify([...tr.querySelectorAll("input, select, textarea")].map((el) => el.tagName === "SELECT" ? [...el.selectedOptions].map((o) => o.value) : el.value))).join("\\n"); })()`);
  const before = await execute(k);
  await waitFor(`(() => { ${H} const op = findOp(${jk(k)}); return !!op.querySelector(".request-url pre") || !!op.querySelector(".validation-errors"); })()`, `a request or validation errors in ${k}`, 20_000);
  await sleep(500);
  out[`${key} after Execute`] = norml(await evaluate(`(() => { ${H} const op = findOp(${jk(k)});
    return JSON.stringify({ requestUrl: op.querySelector(".request-url pre")?.textContent ?? null, curl: op.querySelector(".curl-command .curl")?.textContent ?? op.querySelector(".curl")?.textContent ?? null,
      errors: op.querySelector(".validation-errors")?.textContent ?? null }); })()`));
  out[`${key} server received`] = norml(JSON.stringify(received.slice(before)));
};
const snapshot = async () => {
  const out = {};
  for (const spec of ["oas3", "swagger2"]) {
    await load(spec);
    await snapshotOp(out, `${spec} GET /authors`, "GET /authors");
    await load(spec, "&placeholders=off");
    await snapshotOp(out, `${spec} placeholders off GET /books`, "GET /books");
    await snapshotOp(out, `${spec} placeholders off GET /books/{bookId}`, "GET /books/{bookId}");
  }
  return out;
};

if (mode === "record" || mode === "unchanged") {
  const got = await snapshot();
  if (mode === "record") {
    fs.writeFileSync(BASELINE, JSON.stringify(got, null, 1) + "\n");
    console.log(`recorded ${Object.keys(got).length} stock snapshots in ${BASELINE}`);
    cleanup(); process.exit(0);
  }
  const base = JSON.parse(fs.readFileSync(BASELINE, "utf8"));
  const bad = [];
  for (const [k, html] of Object.entries(base)) {
    if (got[k] !== html) {
      const a = got[k] || ""; let i = 0;
      while (i < a.length && a[i] === html[i]) i++;
      bad.push(`${k}: differs from stock at char ${i}: stock "${html.slice(Math.max(0, i - 80), i + 80)}" vs now "${a.slice(Math.max(0, i - 80), i + 80)}"`);
    }
  }
  if (bad.length) fail(bad.join("\n"));
  console.log(`ok: ${Object.keys(base).length} snapshots equal stock v5.36.0 (GET /authors: no example, default, enum, array, boolean, named examples; GET /books and /books/{bookId} with parameterExamplesAsPlaceholders: false; parameters DOM read-only and after Try it out, input values, request URL and curl after Execute, what the server received; OpenAPI 3.0 and Swagger 2.0)`);
  cleanup(); process.exit(0);
}

// ---- shown ----
for (const spec of ["oas3", "swagger2"]) {
  await load(spec);
  const k = "GET /books";
  await expand(k);
  await tryItOut(k);
  for (const [name, [value, placeholder]] of Object.entries(expectBooks[spec])) {
    const f = await field(k, name);
    if (f.missing) fail(`${spec} ${k}: no ${f.missing} for parameter ${name}`);
    if (f.value !== value) fail(`${spec} ${k} after Try it out: ${name} is filled in with "${f.value}", expected ${value ? `"${value}"` : "an empty field"}`);
    if (placeholder !== null && f.placeholder !== placeholder) fail(`${spec} ${k} after Try it out: ${name} shows the placeholder "${f.placeholder}", expected the example "${placeholder}"`);
    if (!f.shown || !f.onTop) fail(`${spec} ${k}: the ${name} field is not visible`);
  }
  // Execute without typing: examples are not sent, the default is
  let before = await execute(k);
  const t0 = Date.now();
  while (received.length === before && Date.now() - t0 < 15_000) await sleep(100);
  if (received.length === before) fail(`${spec} ${k}: Execute sent no request`);
  let got = received[received.length - 1];
  if (got.url !== "/api/books?limit=10") fail(`${spec} ${k}: Execute without typing sent ${got.url}, expected /api/books?limit=10 (examples must not be sent)`);
  if (got.tag !== null) fail(`${spec} ${k}: Execute without typing sent the header X-Request-Tag: ${got.tag}`);
  await waitFor(`(() => { ${H} return (findOp(${jk(k)}).querySelector(".request-url pre")?.textContent || "").includes("/api/books"); })()`, `the request URL in ${k}`, 15_000);
  const shownUrl = norml(await requestUrl(k));
  if (shownUrl !== "ORIGIN/api/books?limit=10") fail(`${spec} ${k}: the Request URL shows ${shownUrl}`);
  // a typed value is sent
  await typeInto(k, "author", "Grace Example");
  before = await execute(k);
  const t1 = Date.now();
  while (received.length === before && Date.now() - t1 < 15_000) await sleep(100);
  got = received[received.length - 1];
  if (received.length === before || got.url !== "/api/books?author=Grace%20Example&limit=10") fail(`${spec} ${k}: after typing an author, Execute sent ${received.length === before ? "nothing" : got.url}, expected /api/books?author=Grace%20Example&limit=10`);

  // a required path parameter with an example must be typed; nothing is sent until it is
  const k2 = "GET /books/{bookId}";
  await expand(k2);
  await tryItOut(k2);
  const f = await field(k2, "bookId");
  if (f.missing) fail(`${spec} ${k2}: no ${f.missing} for bookId`);
  if (f.value !== "" || f.placeholder !== "bk-1042") fail(`${spec} ${k2} after Try it out: bookId is "${f.value}" with placeholder "${f.placeholder}", expected empty with placeholder "bk-1042"`);
  before = await execute(k2);
  await waitFor(`(() => { ${H} return /bookId/.test(findOp(${jk(k2)}).querySelector(".validation-errors")?.textContent || ""); })()`, `the "bookId is required" message in ${k2}`, 15_000);
  await sleep(800);
  if (received.length !== before) fail(`${spec} ${k2}: Execute with an empty bookId sent ${received[received.length - 1].url}`);
  await typeInto(k2, "bookId", "bk-7");
  before = await execute(k2);
  const t2 = Date.now();
  while (received.length === before && Date.now() - t2 < 15_000) await sleep(100);
  if (received.length === before || received[received.length - 1].url !== "/api/books/bk-7") fail(`${spec} ${k2}: after typing bk-7, Execute sent ${received.length === before ? "nothing" : received[received.length - 1].url}`);

  console.log(`ok ${spec}: after Try it out the example fields are empty with the example as placeholder (${Object.entries(expectBooks[spec]).filter(([, [, p]]) => p !== null).map(([n, [, p]]) => `${n}="${p}"`).join(", ")}), limit keeps its default 10; Execute sends /api/books?limit=10 with no example and no X-Request-Tag header; a typed author is sent; an empty required bookId is refused (nothing sent) and a typed one is sent`);
}
cleanup();
process.exit(0);
