import { build as esbuild } from "esbuild";
import { build as viteBuild } from "vite";
import { rm, readFile, copyFile, mkdir, cp } from "fs/promises";
import { createRequire } from "module";
import path from "path";

// Packages to bundle inline (rather than leave as external require() calls).
// sql.js must be bundled so its JS is included in the server bundle.
const allowlist = [
  "sql.js",
  "axios",
  "cors",
  "date-fns",
  "express",
  "express-rate-limit",
  "express-session",
  "jsonwebtoken",
  "memorystore",
  "multer",
  "nanoid",
  "nodemailer",
  "openai",
  "passport",
  "passport-local",
  "stripe",
  "uuid",
  "ws",
  "xlsx",
  "zod",
  "zod-validation-error",
];

async function buildAll() {
  await rm("dist", { recursive: true, force: true });

  console.log("building client...");
  await viteBuild();

  console.log("building server...");
  const pkg = JSON.parse(await readFile("package.json", "utf-8"));
  const allDeps = [
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ];
  const externals = allDeps.filter((dep) => !allowlist.includes(dep));

  await esbuild({
    entryPoints: ["server/index.ts"],
    platform: "node",
    bundle: true,
    format: "cjs",
    outfile: "dist/index.cjs",
    define: {
      "process.env.NODE_ENV": '"production"',
    },
    minify: true,
    external: externals,
    logLevel: "info",
  });

  // Copy the sql.js WASM file next to the server bundle so it can be
  // loaded at runtime without needing node_modules.
  await mkdir("dist", { recursive: true });
  try {
    const req = createRequire(import.meta.url);
    // require.resolve("sql.js") → .../node_modules/sql.js/dist/sql-wasm.js
    // path.dirname(...)         → .../node_modules/sql.js/dist
    const sqlJsEntry = req.resolve("sql.js");
    const sqlJsDistDir = path.dirname(sqlJsEntry);
    const wasmSrc = path.join(sqlJsDistDir, "sql-wasm.wasm");
    const wasmDest = path.join("dist", "sql-wasm.wasm");
    await copyFile(wasmSrc, wasmDest);
    console.log(`copied ${wasmSrc} → ${wasmDest}`);
  } catch (e) {
    console.error("Could not copy sql-wasm.wasm:", e);
    process.exit(1); // Fail the build — the app won't work without the WASM
  }

  // Keep PDFKit outside the CommonJS bundle. Its font and Unicode data use
  // module-relative URLs, which esbuild cannot preserve when it inlines the
  // package into a CommonJS file. Copy only PDFKit's production dependency
  // closure under dist/node_modules so Node resolves each package and its data
  // files from their original package-relative locations at runtime.
  try {
    const sourceNodeModules = path.resolve("node_modules");
    const destNodeModules = path.resolve("dist/node_modules");
    await rm(destNodeModules, { recursive: true, force: true });
    await mkdir(destNodeModules, { recursive: true });
    const copied = new Set<string>();

    async function copyPackage(name: string, fromDir: string): Promise<void> {
      const req = createRequire(path.join(fromDir, "package.json"));
      const resolved = req.resolve(name);
      let packageDir = path.dirname(resolved);
      let metadata: { name?: string; dependencies?: Record<string, string> } | undefined;

      while (packageDir.startsWith(`${sourceNodeModules}${path.sep}`)) {
        try {
          metadata = JSON.parse(
            await readFile(path.join(packageDir, "package.json"), "utf-8")
          );
          if (metadata.name === name) break;
        } catch {
          // Keep walking up until the package root is found.
        }
        packageDir = path.dirname(packageDir);
      }

      if (!metadata || metadata.name !== name) {
        throw new Error(`Could not locate the installed package root for ${name}`);
      }

      const source = path.resolve(packageDir);
      if (copied.has(source)) return;
      const relative = path.relative(sourceNodeModules, source);
      if (relative.startsWith("..")) {
        throw new Error(`Resolved ${name} outside node_modules: ${source}`);
      }
      const destination = path.join(destNodeModules, relative);
      await mkdir(path.dirname(destination), { recursive: true });
      await cp(source, destination, { recursive: true, force: true });
      copied.add(source);

      for (const dependency of Object.keys(metadata.dependencies ?? {})) {
        await copyPackage(dependency, source);
      }
    }

    await copyPackage("pdfkit", process.cwd());
    console.log(`copied ${copied.size} PDFKit runtime packages → dist/node_modules/`);
  } catch (e) {
    console.error("Could not copy PDFKit runtime dependencies:", e);
    process.exit(1);
  }
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
