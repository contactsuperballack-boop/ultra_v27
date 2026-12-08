import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const run = (script, dir) => spawnSync(process.execPath, [join(here, script), dir], { encoding: "utf8", env: { ...process.env, NODE_PATH: "" } });
const put = (file, text) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, text); };

function repoWith(versions) {
  const root = mkdtempSync(join(tmpdir(), "ultra-tc-"));
  for (const [workspace, version] of Object.entries(versions)) {
    put(join(root, workspace, "package.json"), JSON.stringify({ name: workspace }));
    put(join(root, workspace, "node_modules", "typescript", "package.json"), JSON.stringify({ name: "typescript", version }));
  }
  return root;
}

test("toolchain: one supported TypeScript everywhere passes", () => {
  const result = run("check-toolchain.mjs", repoWith({ "apps/web": "5.7.2", "packages/api": "5.7.2" }));
  assert.equal(result.status, 0, result.stderr);
});

test("toolchain: TypeScript 7 is rejected with a clear message", () => {
  const result = run("check-toolchain.mjs", repoWith({ "apps/web": "7.0.2", "packages/api": "5.7.2" }));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /apps\/web resolves TypeScript 7\.0\.2/);
  assert.match(result.stderr, /different TypeScript versions/);
});

test("toolchain: nothing installed is reported, not silently passed", () => {
  const result = run("check-toolchain.mjs", mkdtempSync(join(tmpdir(), "ultra-tc-empty-")));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /pnpm install/);
});

function webWith({ tsconfig, files, nextConfig }) {
  const web = mkdtempSync(join(tmpdir(), "ultra-web-"));
  put(join(web, "tsconfig.json"), JSON.stringify(tsconfig));
  for (const [name, text] of Object.entries(files)) put(join(web, name), text);
  if (nextConfig) put(join(web, "next.config.js"), nextConfig);
  return web;
}
const GOOD = { compilerOptions: { baseUrl: ".", paths: { "@/*": ["./*"] } } };

test("aliases: every @/ import resolving to a file passes (file, directory index, tsx)", () => {
  const web = webWith({ tsconfig: GOOD, files: { "lib/trpc.ts": "export const trpc = 1;", "components/Box/index.tsx": "export {}", "app/page.tsx": 'import { trpc } from "@/lib/trpc";\nimport Box from "@/components/Box";\nconst x = import("@/lib/trpc");' } });
  const result = run("check-aliases.mjs", web);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /3 "@\/" imports/);
});

test("aliases: an import that points nowhere is reported with its file", () => {
  const web = webWith({ tsconfig: GOOD, files: { "app/page.tsx": 'import { trpc } from "@/lib/missing";' } });
  const result = run("check-aliases.mjs", web);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /app\/page\.tsx: cannot resolve "@\/lib\/missing"/);
});

test("aliases: paths without baseUrl is rejected", () => {
  const web = webWith({ tsconfig: { compilerOptions: { paths: { "@/*": ["./*"] } } }, files: { "lib/a.ts": "" } });
  const result = run("check-aliases.mjs", web);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /no "baseUrl"/);
});

test("aliases: a hand-written webpack alias in next.config.js is rejected, a comment about one is not", () => {
  const bad = webWith({ tsconfig: GOOD, files: { "lib/a.ts": "" }, nextConfig: "module.exports = { webpack(config) { config.resolve.alias['@'] = __dirname; return config; } };" });
  assert.equal(run("check-aliases.mjs", bad).status, 1);
  const ok = webWith({ tsconfig: GOOD, files: { "lib/a.ts": "" }, nextConfig: "// no webpack alias here on purpose\nmodule.exports = { transpilePackages: [] };" });
  assert.equal(run("check-aliases.mjs", ok).status, 0);
});

import { findOverflowingFiles } from "./find-typecheck-overflow.mjs";

function fakeProgram(behaviour) {
  const files = Object.keys(behaviour).map((fileName) => ({ fileName, isDeclarationFile: false }));
  files.push({ fileName: "/repo/node_modules/x/index.d.ts", isDeclarationFile: true }, { fileName: "/repo/node_modules/y/index.ts", isDeclarationFile: false });
  return { getSourceFiles: () => files, getSemanticDiagnostics: (file) => { const act = behaviour[file.fileName]; if (act) act(); return []; } };
}
const overflow = () => { throw new RangeError("Maximum call stack size exceeded"); };

test("overflow finder: clean project reports no hits and skips declarations and node_modules", () => {
  const result = findOverflowingFiles(fakeProgram({ "/repo/a.ts": null, "/repo/b.ts": null }));
  assert.deepEqual(result, { checked: 2, hits: [] });
});

test("overflow finder: names the first overflowing file and stops, or lists all with all:true", () => {
  const program = () => fakeProgram({ "/repo/a.ts": null, "/repo/route.ts": overflow, "/repo/later.ts": overflow });
  assert.deepEqual(findOverflowingFiles(program()).hits.map((h) => h.file), ["/repo/route.ts"]);
  assert.deepEqual(findOverflowingFiles(program(), { all: true }).hits.map((h) => h.file), ["/repo/route.ts", "/repo/later.ts"]);
});

test("overflow finder: any other error is not swallowed", () => {
  assert.throws(() => findOverflowingFiles(fakeProgram({ "/repo/a.ts": () => { throw new Error("boom"); } })), /boom/);
});
