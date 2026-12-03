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
import { getLocationUpdateProps } from "@/emails/location-update-data";
import {
  findUnreachableLinks,
  renderLocationUpdate,
} from "@/emails/render-location-update";

const { values } = parseArgs({
  options: {
    name: { type: "string" },
    note: { type: "string" },
    "no-open": { type: "boolean", default: false },
  },
});

const props = getLocationUpdateProps({ name: values.name, note: values.note });
const { html, text } = await renderLocationUpdate(props);

const outDir = ".email-preview";
mkdirSync(outDir, { recursive: true });
const htmlPath = join(outDir, "location-update.html");
writeFileSync(htmlPath, html);
writeFileSync(join(outDir, "location-update.txt"), text);

console.log(`Rendered email for ${props.location.title}, ${props.location.region}`);
console.log(`  ${htmlPath}`);
console.log(`  ${join(outDir, "location-update.txt")}`);

const problems = await findUnreachableLinks(props);
if (problems.length === 0) {
  console.log("  ✔ Cover photo, location page, and fonts are live");
} else {
  for (const p of problems) console.warn(`  ✖ ${p}`);
  console.warn("  Deploy the site before sending, or recipients will see broken links.");
}

if (!values["no-open"]) execFile("open", [htmlPath]);
