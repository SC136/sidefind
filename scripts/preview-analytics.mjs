import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";

const origin = "http://127.0.0.1:3000";
const { SIDEFIND_BOT_ENV, ...base } = process.env;
delete base.TOKEN;
const key = randomBytes(32).toString("hex");
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-H", "127.0.0.1", "-p", "3000"], {
  stdio: "inherit", env: { ...base, SIDEFIND_LOCAL_PREVIEW: "1", NEXT_PUBLIC_SIDEFIND_ANALYTICS: "1", SIDEFIND_SYNC_KEY: key },
});
let collector;
server.on("exit", code => {
  collector?.kill();
  process.exit(code ?? 0);
});
process.on("SIGINT", () => server.kill());
process.on("SIGTERM", () => server.kill());
if (SIDEFIND_BOT_ENV && !process.env.SIDEFIND_TEST) {
  for (let i = 0; i < 40; i++) {
    await wait(500);
    try {
      const ready = await fetch(origin + "/admin/analytics", { redirect: "error" });
      if (!ready.ok) continue;
      collector = spawn(process.execPath, ["scripts/sync-discord.mjs", "--watch"], {
        stdio: "inherit", env: { ...base, SIDEFIND_BOT_ENV, SIDEFIND_ORIGIN: origin, SIDEFIND_SYNC_KEY: key },
      });
      break;
    } catch { /* Still starting. */ }
  }
  if (!collector) console.error("Preview unavailable. Discord sync did not start.");
}
