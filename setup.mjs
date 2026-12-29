import { existsSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const bin = "node_modules/next/dist/bin/next",
  flag = ".next/hotel-version";
const version = createHash("sha256").update(
  process.platform + process.arch + process.versions.node,
);
for (const f of [
  "package-lock.json",
  "next.config.mjs",
  ...readdirSync("app", { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => f.parentPath + "/" + f.name)
    .sort(),
])
  version.update(readFileSync(f));
const digest = version.digest("hex");
function run(program, args) {
  const result = spawnSync(program, args, {
    stdio: "inherit",
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
if (
  process.argv.includes("--repair") ||
  !existsSync(bin) ||
  !existsSync(".next/BUILD_ID") ||
  !existsSync(flag) ||
  readFileSync(flag, "utf8") !== digest
) {
  console.log("Installing the locked dependencies. Keep this window open.");
  const args = [
    "ci",
    "--include=dev",
    "--include=optional",
    "--bin-links=true",
    "--no-audit",
    "--no-fund",
  ];
  if (process.platform === "win32")
    run("cmd.exe", ["/d", "/c", "npm.cmd", ...args]);
  else run("npm", args);
  if (!existsSync(bin))
    throw Error("Next installation incomplete. Check npm output above.");
  console.log("Building the hotel website...");
  run(process.execPath, [bin, "build", "--webpack"]);
  writeFileSync(flag, digest);
}
await import("./start.mjs");
