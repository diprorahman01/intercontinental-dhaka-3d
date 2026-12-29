import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
if (!existsSync(".env.local"))
  writeFileSync(
    ".env.local",
    "ADMIN_CODE=" + randomBytes(14).toString("hex") + "\n",
    { mode: 0o600 },
  );
import { createServer } from "node:net";
function available(port) {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", (err) =>
      err.code === "EADDRINUSE" ? resolve(false) : reject(err),
    );
    server.listen(port, "127.0.0.1", () => server.close(() => resolve(true)));
  });
}
let port = 3000;
while (!(await available(port))) {
  if (++port > 3099) throw Error("No free port between 3000 and 3099");
}
const url = "http://127.0.0.1:" + port;
console.log("Hotel preview will open at " + url);
const proc = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    String(port),
  ],
  { stdio: "inherit" },
);
proc.on("exit", (code) => process.exit(code ?? 0));
for (let i = 0; i < 50; i++) {
  await new Promise((resolve) => setTimeout(resolve, 400));
  try {
    const page = await fetch(url);
    const html = await page.text();
    const css = html.match(/href="([^"]+\.css[^"]*)"/)?.[1];
    if (
      page.ok &&
      html.includes("Start virtual tour") &&
      css &&
      (await fetch(new URL(css, url))).ok
    ) {
      console.log("Open " + url);
      if (process.platform === "win32") spawn("cmd", ["/c", "start", "", url]);
      break;
    }
  } catch {}
}
