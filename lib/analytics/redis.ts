import type { Event } from "./events";
import type { Day, Sample } from "./report";

type Command = (string | number)[];
const lifetime = 35 * 86400;

async function pipeline(commands: Command[]) {
  const url = process.env.SIDEFIND_REDIS_URL;
  const token = process.env.SIDEFIND_REDIS_TOKEN;
  if (!url?.startsWith("https://") || !token) throw Error("Missing analytics store");
  const response = await fetch(url + "/pipeline", {
    method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(5500),
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
  });
  if (!response.ok) throw Error("Analytics storage unavailable");
  const results = await response.json() as { result?: unknown; error?: string }[];
  if (results.length !== commands.length || results.some(item => item.error || !("result" in item)))
    throw Error("Analytics command failed");
  return results.map(item => item.result);
}

// Atomic, bounded counters. No raw activity stream or per-visitor records.
const update = `
local key = KEYS[1]
local kind, value, extra = ARGV[1], ARGV[2], ARGV[3]
local size = redis.call('HLEN', key)
if kind == 'snapshot' then
  local previous = redis.call('HGET', key, 'last')
  if previous then
    local last = cjson.decode(previous)
    local next = cjson.decode(value)
    if next.at <= last.at then return 0 end
    if next.uses < last.uses then redis.call('HSET', key, 'reset', 1) end
  else
    redis.call('HSET', key, 'first', value)
  end
  redis.call('HSET', key, 'last', value)
elseif kind == 'showAll' then
  redis.call('HINCRBY', key, 'showAll', 1)
elseif kind == 'search' then
  redis.call('HINCRBY', key, 'searches', 1)
  if extra == '1' then redis.call('HINCRBY', key, 'empty', 1) end
  if value ~= '' and (size < 1000 or redis.call('HEXISTS', key, 'term:' .. value) == 1) then
    redis.call('HINCRBY', key, 'term:' .. value, 1)
    if extra == '1' then redis.call('HINCRBY', key, 'miss:' .. value, 1) end
  end
else
  redis.call('HINCRBY', key, kind .. ':' .. value, 1)
end
if size == 0 then redis.call('EXPIRE', key, ARGV[4]) end
return 1`;

export async function writeCounter(key: string, event: Event | Sample) {
  let args: [string, string, number];
  if ("uses" in event) args = ["snapshot", JSON.stringify(event), 0];
  else if (event.kind === "page") throw Error("Traffic is supplied by Analytics Hub");
  else if (event.kind === "showAll") args = ["showAll", "", 0];
  else if (event.kind === "search") args = ["search", event.term, Number(event.empty)];
  else args = [event.kind, "placement" in event ? event.placement : event.id, 0];
  await pipeline([["EVAL", update, 1, key, ...args, lifetime]]);
}

export function decodeDay(fields: unknown, day: Day) {
  if (!Array.isArray(fields) || fields.length % 2) throw Error("Malformed daily counters");
  if (!fields.length) return null;
  for (let i = 0; i < fields.length; i += 2) {
    const [kind, name] = String(fields[i]).split(":");
    const value = fields[i + 1];
    const n = Number(value);
    if (kind === "first" || kind === "last") {
      const sample = JSON.parse(value);
      if (!Number.isSafeInteger(sample.at) || !Number.isSafeInteger(sample.uses)) throw Error("Invalid invite sample");
      day[kind] = sample;
    } else if (Number.isSafeInteger(n) && n >= 0) {
      if (kind === "reset") day.reset = !!n;
      if (kind === "searches" || kind === "empty" || kind === "showAll") day[kind] = n;
      if (kind === "discord" && (name === "header" || name === "banner" || name === "empty")) day.clicks[name] = n;
      if (kind === "support" && (name === "header" || name === "line" || name === "footer")) day.support[name] = n;
      if (kind === "view") day.views[name] = n;
      if (kind === "repo") day.repos[name] = n;
      if (kind === "term") day.terms[name] = n;
      if (kind === "miss") day.misses[name] = n;
    }
  }
  return day;
}

export async function readCounters(keys: string[]) {
  return pipeline(keys.map(key => ["HGETALL", key]));
}
