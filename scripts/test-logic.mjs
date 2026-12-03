// Runs the framework-free test suites (mock services, helpers, receipts, translations)
// using nothing but Node. It copies the sources to a temp folder, rewrites Nuxt's `~`/`~~`
// import aliases and JSON imports so plain Node can load them, then runs every tests/*.test.mjs.
import { spawnSync } from "node:child_process"
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const project = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const sandbox = mkdtempSync(join(tmpdir(), "paldo-logic-"))
const rootUrl = pathToFileURL(sandbox).href

function rewrite(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) { rewrite(path); continue }
    if (!name.endsWith(".js")) continue
    const source = readFileSync(path, "utf8")
      .replace(/(["'])~~\//g, `$1${rootUrl}/`)
      .replace(/(["'])~\//g, `$1${rootUrl}/app/`)
      .replace(/(from\s+(["'])[^"']+\.json\2)(?!\s+with)/g, '$1 with { type: "json" }')
    writeFileSync(path, source)
  }
}

let failed = 0
try {
  for (const dir of ["config", "shared", "services", "mocks"]) cpSync(join(project, dir), join(sandbox, dir), { recursive: true })
  for (const dir of ["utils", "i18n"]) cpSync(join(project, "app", dir), join(sandbox, "app", dir), { recursive: true })
  cpSync(join(project, "tests"), join(sandbox, "tests"), { recursive: true })
  cpSync(join(project, "docs"), join(sandbox, "docs"), { recursive: true })
  rewrite(sandbox)

  const only = process.argv[2] // optional: `npm run test:logic -- api-contract` runs matching suites only
  const suites = readdirSync(join(sandbox, "tests")).filter((name) => name.endsWith(".test.mjs") && (!only || name.includes(only))).sort()
  console.log(`Running ${suites.length} suites on Node ${process.versions.node}\n`)
  for (const suite of suites) {
    const run = spawnSync(process.execPath, [join(sandbox, "tests", suite)], { env: { ...process.env, PALDO_TEST_ROOT: rootUrl }, encoding: "utf8" })
    const out = (run.stdout || "").trim().split("\n").pop()
    if (run.status === 0) {
      console.log(`  PASS  ${suite.padEnd(28)} ${out}`)
    } else {
      failed++
      console.log(`  FAIL  ${suite}`)
      console.log((run.stderr || run.stdout || "").split("\n").filter((line) => !line.includes("node:internal")).slice(0, 14).map((line) => "        " + line).join("\n"))
    }
  }
  console.log(failed ? `\n${failed} suite(s) FAILED` : "\nAll suites passed.")
} finally {
  rmSync(sandbox, { recursive: true, force: true })
}
process.exit(failed ? 1 : 0)
