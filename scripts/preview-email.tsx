// Renders the "where we are now" email for the current location to local
// files and opens it in the browser. This script NEVER sends email.
//
//   pnpm email:preview
//   pnpm email:preview --name Sam --note "We just found the best taco truck."
//
// Output (gitignored): .email-preview/location-update.html and .txt — the
// plain-text version is what to send alongside the HTML as the text/plain part.

import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { render, toPlainText } from "@react-email/render";
import { LocationUpdate } from "@/emails/LocationUpdate";
import { getLocationUpdateProps } from "@/emails/location-update-data";

const { values } = parseArgs({
  options: {
    name: { type: "string" },
    note: { type: "string" },
    "no-open": { type: "boolean", default: false },
  },
});

const props = getLocationUpdateProps({ name: values.name, note: values.note });
const html = await render(<LocationUpdate {...props} />);
const text = toPlainText(html);

const outDir = ".email-preview";
mkdirSync(outDir, { recursive: true });
const htmlPath = join(outDir, "location-update.html");
writeFileSync(htmlPath, html);
writeFileSync(join(outDir, "location-update.txt"), text);

console.log(`Rendered email for ${props.location.title}, ${props.location.region}`);
console.log(`  ${htmlPath}`);
console.log(`  ${join(outDir, "location-update.txt")}`);

// The email points at the LIVE site, so a location (or a new cover photo)
// that hasn't been deployed yet shows a broken image and a 404 link.
const checks = [
  ["Cover photo", props.location.cover.src],
  ["Location page", props.location.url],
] as const;
let allLive = true;
for (const [label, url] of checks) {
  const status = await fetch(url, { method: "HEAD" })
    .then((r) => r.status)
    .catch(() => 0);
  if (status !== 200) {
    allLive = false;
    console.warn(`  ✖ ${label} is not live yet (HTTP ${status || "error"}): ${url}`);
  }
}
if (allLive) console.log("  ✔ Cover photo and location page are live");
else console.warn("  Deploy the site before sending, or recipients will see broken links.");

if (!values["no-open"]) execFile("open", [htmlPath]);
