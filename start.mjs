import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
if (!existsSync(".env.local"))
  writeFileSync(
    ".env.local",
    "ADMIN_CODE=" + randomBytes(14).toString("hex") + "\n",
    { mode: 0o600 },
  );
const url = "http://127.0.0.1:3000";
const proc = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1"],
  { stdio: "inherit" },
);
proc.on("exit", (code) => process.exit(code ?? 0));
for (let i = 0; i < 50; i++) {
  await new Promise((resolve) => setTimeout(resolve, 400));
  try {
    if ((await fetch(url)).ok) {
      console.log("Open " + url);
      if (process.platform === "win32") spawn("cmd", ["/c", "start", "", url]);
      break;
    }
  } catch {}
}
