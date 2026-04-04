const { execFileSync } = require("child_process");
const esbuild = require("esbuild");
const fs = require("fs");
const path = require("path");

async function main() {
  const projectRoot = path.resolve(__dirname, "..");
  const outdir = path.join(projectRoot, "frontend", "dist");
  const wasmSource = path.join(
    projectRoot,
    "node_modules",
    "@worldcoin",
    "idkit-core",
    "dist",
    "idkit_wasm_bg.wasm",
  );
  const wasmTarget = path.join(outdir, "idkit_wasm_bg.wasm");
  const tscEntry = require.resolve("typescript/bin/tsc");

  fs.rmSync(outdir, { force: true, recursive: true });
  fs.mkdirSync(outdir, { recursive: true });

  await esbuild.build({
    bundle: true,
    entryPoints: [path.join(projectRoot, "index.ts")],
    format: "esm",
    outfile: path.join(outdir, "index.js"),
    platform: "browser",
    sourcemap: true,
  });

  execFileSync(process.execPath, [tscEntry, "-p", path.join(projectRoot, "tsconfig.json"), "--emitDeclarationOnly"], {
    stdio: "inherit",
  });

  fs.copyFileSync(wasmSource, wasmTarget);

  console.log(`Copied World ID WASM to ${wasmTarget}`);
  console.log(`Built ESM SDK: ${path.join(outdir, "index.js")}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
