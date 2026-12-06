// Runs vitest from a working directory whose Windows drive letter is upper-case.
// A shell started as "d:\..." (VS Code does this) makes vitest load its runner twice, once per
// spelling of the drive, and every suite then fails with "Cannot read properties of undefined (reading 'config')".
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const cwd = process.cwd().replace(/^[a-z](?=:)/, (d) => d.toUpperCase());
const bin = join(cwd, "node_modules", "vitest", "vitest.mjs");
const { status } = spawnSync(process.execPath, [bin, ...process.argv.slice(2)], { cwd, stdio: "inherit" });
process.exit(status ?? 1);
