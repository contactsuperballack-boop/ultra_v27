#!/usr/bin/env node
// Finds which source file makes the TypeScript compiler overflow its stack
// ("Maximum call stack size exceeded") and what the checker was doing.
//
// `next build` and `tsc` report only that the worker died. This checks the
// project one file at a time through the compiler API, so the first file whose
// checking recurses forever is named, together with the checker functions at
// the top of the stack.
//
//   pnpm find:typecheck-overflow                       # apps/web
//   pnpm find:typecheck-overflow packages/api/tsconfig.json
//   node scripts/find-typecheck-overflow.mjs <tsconfig> [--all]   # --all keeps going after the first hit
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** Pure and exported so the behaviour can be tested without a real compiler. */
export function findOverflowingFiles(program, { all = false } = {}) {
  const hits = [];
  let checked = 0;
  for (const file of program.getSourceFiles()) {
    if (file.isDeclarationFile || file.fileName.includes("node_modules")) continue;
    checked += 1;
    try {
      program.getSemanticDiagnostics(file);
    } catch (error) {
      if (error instanceof RangeError && /call stack/i.test(error.message)) {
        const frames = String(error.stack ?? "").split("\n").slice(1, 60).map((line) => /at (?:\w+\.)?(\w+)/.exec(line)?.[1]).filter(Boolean);
        hits.push({ file: file.fileName, topFrames: [...new Set(frames)].slice(0, 12) });
        if (!all) break;
      } else {
        throw error;
      }
    }
  }
  return { checked, hits };
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (invokedDirectly) {
  const here = dirname(fileURLToPath(import.meta.url));
  const args = process.argv.slice(2);
  const all = args.includes("--all");
  const tsconfigPath = resolve(args.find((a) => !a.startsWith("--")) ?? join(here, "..", "apps", "web", "tsconfig.json"));
  const ts = createRequire(tsconfigPath)("typescript");
  const read = ts.getParsedCommandLineOfConfigFile(tsconfigPath, {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: (d) => { throw new Error(ts.flattenDiagnosticMessageText(d.messageText, "\n")); } });
  console.log(`TypeScript ${ts.version}; checking ${read.fileNames.length} files from ${relative(process.cwd(), tsconfigPath)} one at a time...`);
  const program = ts.createProgram({ rootNames: read.fileNames, options: { ...read.options, noEmit: true } });
  const { checked, hits } = findOverflowingFiles(program, { all });
  if (hits.length === 0) {
    console.log(`No stack overflow in ${checked} files. If the build still crashes, run "pnpm typecheck" and "next build" separately and compare.`);
  } else {
    for (const hit of hits) {
      console.log(`\nStack overflow while checking: ${relative(process.cwd(), hit.file)}`);
      console.log(`Checker functions at the top of the stack: ${hit.topFrames.join(" > ")}`);
    }
    console.log("\nNext steps: open that file, find the type it builds or imports (generics that refer to themselves, deeply nested conditional types, a very large inferred router/union type), give the exported value an explicit type annotation, and re-run this script.");
    process.exit(1);
  }
}
