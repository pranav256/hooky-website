import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { spawn, spawnSync } from "node:child_process";
import { createWriteStream, mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import studioPaths from "./studio-assets.cjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const studioDir = studioPaths.resolveStudioDir(process.argv[2]);
const engine = resolve(studioDir, "../../..");
const unit = spawnSync(process.execPath, ["--test", resolve(engine, "tests/studio-captions.test.cjs"),
  resolve(engine, "tests/studio-creative.test.cjs"),
  resolve(engine, "tests/studio-covers.test.cjs")], { stdio: "inherit", windowsHide: true });
assert.equal(unit.status, 0, "Studio JavaScript unit tests must pass before browser checks");
const editor = spawnSync(process.execPath, [resolve(root, "scripts/check-studio-editor-state.mjs"), studioDir], { stdio: "inherit", windowsHide: true });
assert.equal(editor.status, 0, "Studio editor state tests must pass before browser checks");
const iconRuntime = {};
runInNewContext(readFileSync(resolve(studioDir, "lucide.min.js"), "utf8"), iconRuntime);
const usedIcons = new Set(["index.html", "studio.js", "projects.js"].flatMap((file) =>
  [...readFileSync(resolve(studioDir, file), "utf8").matchAll(/data-lucide=["']([^"']+)["']/g)].map((match) => match[1])));
assert(usedIcons.size > 0, "Studio must declare its icons");
for (const name of usedIcons) {
  const exportedName = name.replace(/(^|-)(\w)/g, (_, separator, letter) => letter.toUpperCase());
  assert(iconRuntime.lucide.icons[exportedName], `Missing bundled Studio icon: ${name}`);
}
const require = createRequire(import.meta.url);
const isolated = mkdtempSync(resolve(tmpdir(), "pivocut-browser-"));
const artifacts = resolve(root, ".design-review");
mkdirSync(artifacts, { recursive: true });
writeFileSync(resolve(isolated, ".env"), "GEMINI_API_KEY=\n");
writeFileSync(resolve(isolated, "channels.txt"), "");
writeFileSync(resolve(isolated, "links.txt"), "");
const children = [];
const logs = [];
const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
  !/KEY|TOKEN|PASSWORD|SECRET|^(PIVOCUT|HOOKY)_|^STATE_DIR$|^OUTPUT_DIR$|^CHANNELS_FILE$|^LINKS_FILE$|^IG_/i.test(key)));
const freePort = async () => {
  const server = createServer();
  await new Promise((accept, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", accept); });
  const port = server.address().port;
  await new Promise((accept) => server.close(accept));
  return port;
};
const start = (command, args, cwd, env, label) => {
  const log = createWriteStream(resolve(artifacts, `${label}.log`));
  logs.push(log);
  const child = spawn(command, args, { cwd, env, detached: process.platform !== "win32", windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.pipe(log, { end: false });
  child.stderr.pipe(log, { end: false });
  child.stderr.pipe(process.stderr, { end: false });
  // Save a rejection handler immediately: a missing binary must not leave a server behind.
  child.done = new Promise((accept, reject) => {
    child.once("error", reject);
    child.once("exit", (code, signal) => code === 0 ? accept() : reject(new Error(`${label} exited (${code ?? signal}); see ${label}.log`)));
  });
  child.done.catch(() => {});
  children.push(child);
  return child;
};
const ready = async (url, child) => {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode) await child.done;
    try { if ((await fetch(url, { signal: AbortSignal.timeout(1000) })).ok) return; } catch { /* still starting */ }
    await new Promise((accept) => setTimeout(accept, 250));
  }
  throw new Error(`Server did not become ready within 60s: ${url}`);
};
try {
  const websitePort = await freePort();
  const studioPort = await freePort();
  const website = `http://127.0.0.1:${websitePort}`;
  const studio = `http://127.0.0.1:${studioPort}`;
  const env = { ...cleanEnv, WEBSITE_URL: website, STUDIO_URL: studio };
  const web = start(process.execPath, [require.resolve("next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", String(websitePort)], root, env, "website-server");
  const python = process.env.ENGINE_PYTHON || resolve(engine, process.platform === "win32" ? ".venv/Scripts/python.exe" : ".venv/bin/python");
  const api = start(python, ["-m", "uvicorn", "pivocut.web.server:app", "--host", "127.0.0.1", "--port", String(studioPort)], engine, {
    ...env, PIVOCUT_PROJECT_ROOT: isolated, PIVOCUT_SETTINGS_SNAPSHOT: "1", GEMINI_API_KEY: "", IG_PASSWORD: "",
    STATE_DIR: resolve(isolated, "state"), OUTPUT_DIR: resolve(isolated, "output"),
    CHANNELS_FILE: resolve(isolated, "channels.txt"), LINKS_FILE: resolve(isolated, "links.txt"),
  }, "studio-server");
  await Promise.all([ready(website, web), ready(studio, api)]);
  for (const script of ["check-ui", "check-improvements", "check-studio-workflow", "check-studio-features", "check-studio-projects"]) {
    console.log(`Running ${script} against production website and isolated Studio`);
    await start(process.execPath, [resolve(root, `scripts/${script}.mjs`)], root, env, script).done;
  }
  console.log("Passed all browser checks; logs retained in .design-review.");
} finally {
  for (const child of children.reverse()) {
    if (!child.pid || child.exitCode !== null || child.signalCode) continue;
    if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" });
    else { try { process.kill(-child.pid, "SIGKILL"); } catch (error) { if (error.code !== "ESRCH") throw error; } }
    await child.done.catch(() => {});
  }
  for (const log of logs) await new Promise((accept) => log.end(accept));
  const cleanupTarget = relative(resolve(tmpdir()), resolve(isolated));
  if (!cleanupTarget || cleanupTarget.startsWith("..") || isAbsolute(cleanupTarget)) throw new Error("Refusing cleanup outside the temporary directory");
  rmSync(isolated, { recursive: true, force: true });
}
