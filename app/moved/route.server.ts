import { movedKeys } from "../../lib/moved";
import { site } from "../../lib/site";

export const dynamic = "force-static";

// Shown at the old address once SIDEFIND_FORWARD is on. See next.config.ts.
export function GET() {
  return new Response(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Sidefind has moved</title>
<script>
var values = {}, hash = location.hash;
try {
  ${JSON.stringify(movedKeys)}.forEach(function (key) {
    var value = localStorage.getItem(key);
    if (value !== null) values[key] = value;
  });
  if (Object.keys(values).length) hash = "#moved=" + encodeURIComponent(JSON.stringify(values));
} catch (error) { /* Storage can be unavailable. */ }
// Opened directly, this page would otherwise forward to itself.
var path = location.pathname === "/moved" ? "/" : location.pathname;
location.replace(${JSON.stringify(site)} + path + location.search + hash);
</script>
<noscript><meta http-equiv="refresh" content="0;url=${site}"></noscript>
</head>
<body><p>Sidefind has moved to <a href="${site}">${site}</a>.</p></body>
</html>
`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
