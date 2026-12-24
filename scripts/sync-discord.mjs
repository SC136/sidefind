import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { setTimeout as wait } from "node:timers/promises";
import discord from "../lib/discord.json" with { type: "json" };

// The original code remains the stable server-side series ID across landing channel changes.
const { invite, landingInvite, guild } = discord;

// Run on the bot host. Only the aggregate counter and its public invite code leave this process.
const endpoint = new URL("/api/activity", process.env.SIDEFIND_ORIGIN);
const local = endpoint.origin === "http://127.0.0.1:3000";
if (!local && endpoint.protocol !== "https:") throw Error("HTTPS required");
const key = process.env.SIDEFIND_SYNC_KEY;
const token = process.env.SIDEFIND_BOT_ENV
  ? parseEnv(readFileSync(process.env.SIDEFIND_BOT_ENV, "utf8")).TOKEN : process.env.TOKEN;
if (!key || key.length < 32 || !token) throw Error("Missing Discord or sync configuration");

async function sync() {
  const response = await fetch("https://discord.com/api/v10/guilds/" + guild + "/invites", {
    headers: { Authorization: "Bot " + token }, redirect: "error", signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw Error("Discord returned " + response.status);
  const rows = await response.json();
  let uses = 0;
  for (const code of new Set([invite, landingInvite])) {
    const count = rows.find(row => row.code === code)?.uses;
    if (!Number.isSafeInteger(count) || count < 0) throw Error("Invite counter unavailable");
    uses += count;
  }
  const saved = await fetch(endpoint, {
    method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "snapshot", invite, uses }), redirect: "error", signal: AbortSignal.timeout(20000),
  });
  if (!saved.ok) throw Error("Sidefind returned " + saved.status);
  console.log(new Date().toISOString(), "Invite uses:", uses);
}

do {
  try { await sync(); }
  catch (error) {
    console.error(error.message);
    if (!process.argv.includes("--watch")) process.exitCode = 1;
  }
  if (!process.argv.includes("--watch")) break;
  await wait(10 * 60 * 1000);
} while (true);
