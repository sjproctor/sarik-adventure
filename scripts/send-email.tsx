// Sends the "where we are now" email for the current location via Resend.
//
//   pnpm email:send                  TEST: one email to EMAIL_TEST_RECIPIENT only
//   pnpm email:send --list           show who would get it; sends nothing
//   pnpm email:send --for-real       email every subscriber (asks to confirm)
//
// Options for any mode:
//   --note "..."      a personal paragraph above the location
//   --subject "..."   override the default "Hello from <place>" subject
//   --name Sam        greeting name for the TEST email (subscribers get their own)
//
// Each subscriber gets their own email (only their address in "To"), so
// replies go to sayhi@ from just that person. Subscribers come from Airtable;
// anyone with the "Unsubscribed" checkbox ticked is skipped.
//
// Safe to re-run: every address emailed for a location is recorded in
// .email-sends/<location-slug>.json and skipped next time, so a send that
// stops partway can simply be run again. Delete that file to email the same
// location to everyone a second time.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { getLocationUpdateProps } from "@/emails/location-update-data";
import {
  findUnreachableLinks,
  renderLocationUpdate,
} from "@/emails/render-location-update";

const FROM = "Sarik's Adventures <sayhi@sarikadventures.com>";
const REPLY_TO = "sayhi@sarikadventures.com";
// Resend's batch endpoint takes at most 100 emails per request.
const BATCH_SIZE = 100;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const { values } = parseArgs({
  options: {
    list: { type: "boolean", default: false },
    "for-real": { type: "boolean", default: false },
    note: { type: "string" },
    subject: { type: "string" },
    name: { type: "string" },
  },
});

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    console.error(`✖ ${name} is not set in .env.local (see .env.example).`);
    process.exit(1);
  }
  return value;
}

type Subscriber = { email: string; firstName?: string };

/** Every subscriber in Airtable: deduped, valid addresses, not unsubscribed. */
async function fetchSubscribers(): Promise<Subscriber[]> {
  // A separate read-only token keeps the website's signup token write-only;
  // falls back to AIRTABLE_TOKEN if that one is also granted read access.
  const token =
    process.env.AIRTABLE_READ_TOKEN?.trim() || requireEnv("AIRTABLE_TOKEN");
  const base = requireEnv("AIRTABLE_BASE_ID");
  const table = requireEnv("AIRTABLE_TABLE_NAME");

  const byEmail = new Map<string, Subscriber>();
  let offset: string | undefined;
  do {
    const url = new URL(
      `https://api.airtable.com/v0/${base}/${encodeURIComponent(table)}`
    );
    url.searchParams.set("pageSize", "100");
    if (offset) url.searchParams.set("offset", offset);

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const hint =
        res.status === 403
          ? " The token can't read this base: set AIRTABLE_READ_TOKEN in .env.local to a" +
            " token with the data.records:read scope, granted access to this base."
          : "";
      throw new Error(
        `Airtable request failed (HTTP ${res.status}).${hint}\n${await res.text()}`
      );
    }
    const page = (await res.json()) as {
      records: { fields: Record<string, unknown> }[];
      offset?: string;
    };
    for (const { fields } of page.records) {
      const email =
        typeof fields.Email === "string"
          ? fields.Email.trim().toLowerCase()
          : "";
      if (!EMAIL_PATTERN.test(email) || fields.Unsubscribed === true) continue;
      const firstName =
        typeof fields.Name === "string"
          ? fields.Name.trim().split(/\s+/)[0] || undefined
          : undefined;
      if (!byEmail.has(email)) byEmail.set(email, { email, firstName });
    }
    offset = page.offset;
  } while (offset);

  return [...byEmail.values()];
}

type OutgoingEmail = {
  from: string;
  to: string[];
  reply_to: string;
  subject: string;
  html: string;
  text: string;
};

async function buildEmail(
  to: string,
  name: string | undefined,
  subject: string
): Promise<OutgoingEmail> {
  const props = getLocationUpdateProps({ name, note: values.note });
  const { html, text } = await renderLocationUpdate(props);
  return { from: FROM, to: [to], reply_to: REPLY_TO, subject, html, text };
}

async function sendBatch(
  apiKey: string,
  emails: OutgoingEmail[],
  idempotencyKey: string
): Promise<void> {
  const res = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      // If this exact batch is retried within 24h, Resend won't send it twice.
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(emails),
  });
  if (!res.ok) {
    throw new Error(
      `Resend request failed (HTTP ${res.status}): ${await res.text()}`
    );
  }
}

// ---- main ----

const location = getLocationUpdateProps().location;
const slug = location.url.split("/").pop()!;
const subject =
  values.subject ?? `Hello from ${location.title}, ${location.region}`;

console.log(`Email: "${subject}"`);
console.log(
  `Location: ${location.title}, ${location.region} (${location.stay})`
);

const linkProblems = await findUnreachableLinks(getLocationUpdateProps());
for (const p of linkProblems) console.warn(`✖ ${p}`);

const logDir = ".email-sends";
const logPath = join(logDir, `${slug}.json`);
const alreadySent = new Set<string>(
  existsSync(logPath) ? JSON.parse(readFileSync(logPath, "utf8")) : []
);

if (!values["for-real"] && !values.list) {
  // TEST mode: exactly one email, to you.
  const apiKey = requireEnv("RESEND_EMAIL_SERVICE");
  const testTo = requireEnv("EMAIL_TEST_RECIPIENT");
  const email = await buildEmail(testTo, values.name, `[TEST] ${subject}`);
  await sendBatch(apiKey, [email], `test/${slug}/${Date.now()}`);
  console.log(`\n✔ Sent a TEST email to ${testTo} only.`);
  console.log(
    "  Nothing went to subscribers. Run with --list to see who would get it."
  );
  process.exit(0);
}

const subscribers = await fetchSubscribers().catch((error: Error) => {
  console.error(`\n✖ ${error.message}`);
  process.exit(1);
});
const pending = subscribers.filter((s) => !alreadySent.has(s.email));

console.log(`\n${subscribers.length} subscriber(s) in Airtable.`);
if (alreadySent.size > 0) {
  console.log(
    `${subscribers.length - pending.length} already got this location's email (${logPath}).`
  );
}
console.log(`${pending.length} would be emailed now:`);
for (const s of pending)
  console.log(`  ${s.email}${s.firstName ? ` (${s.firstName})` : ""}`);

if (values.list) {
  console.log("\n--list: nothing was sent.");
  process.exit(0);
}

// ---- --for-real ----

if (pending.length === 0) {
  console.log("\nNobody left to email.");
  process.exit(0);
}
if (linkProblems.length > 0) {
  console.error(
    "\n✖ Not sending: deploy the site first so the photo, link, and fonts work."
  );
  process.exit(1);
}
// Only a person at a terminal can confirm; a non-interactive run (CI, a
// script, an AI assistant's shell) can never send to the list.
if (!process.stdin.isTTY) {
  console.error(
    "\n✖ --for-real needs an interactive terminal to confirm. Nothing sent."
  );
  process.exit(1);
}
const rl = createInterface({ input: process.stdin, output: process.stdout });
const answer = await rl.question(
  `\nType "send" to email these ${pending.length} people, anything else to cancel: `
);
rl.close();
if (answer.trim().toLowerCase() !== "send") {
  console.log("Cancelled. Nothing sent.");
  process.exit(0);
}

const apiKey = requireEnv("RESEND_EMAIL_SERVICE");
mkdirSync(logDir, { recursive: true });
let sentCount = 0;

for (let i = 0; i < pending.length; i += BATCH_SIZE) {
  const chunk = pending.slice(i, i + BATCH_SIZE);
  const emails = await Promise.all(
    chunk.map((s) => buildEmail(s.email, s.firstName, subject))
  );
  const batchId = createHash("sha256")
    .update(chunk.map((s) => s.email).join(","))
    .digest("hex")
    .slice(0, 16);
  try {
    await sendBatch(apiKey, emails, `location-update/${slug}/${batchId}`);
  } catch (error) {
    console.error(`\n✖ ${(error as Error).message}`);
    console.error(
      `Sent ${sentCount} of ${pending.length} before stopping. Run again to send the rest.`
    );
    process.exit(1);
  }
  for (const s of chunk) alreadySent.add(s.email);
  writeFileSync(logPath, JSON.stringify([...alreadySent].sort(), null, 2));
  sentCount += chunk.length;
  console.log(`  sent ${sentCount}/${pending.length}`);
  // Stay well under Resend's per-second rate limit.
  if (i + BATCH_SIZE < pending.length)
    await new Promise((r) => setTimeout(r, 600));
}

console.log(`\n✔ Emailed ${sentCount} subscriber(s). Recorded in ${logPath}.`);
