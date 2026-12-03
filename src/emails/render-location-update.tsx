import { render, toPlainText } from "@react-email/render";
import {
  LocationUpdate,
  emailFontUrls,
  type LocationUpdateProps,
} from "./LocationUpdate";

/** Renders the email to its HTML and plain-text parts (send both). */
export async function renderLocationUpdate(
  props: LocationUpdateProps
): Promise<{ html: string; text: string }> {
  const html = await render(<LocationUpdate {...props} />);
  return { html, text: toPlainText(html) };
}

/**
 * The email points at the LIVE site, so a location (or a new cover photo, or
 * the email fonts) that hasn't been deployed yet shows a broken image, a 404
 * link, or fallback fonts. Returns a message for each URL that isn't serving
 * yet; empty means all good.
 */
export async function findUnreachableLinks(
  props: LocationUpdateProps
): Promise<string[]> {
  const fonts = emailFontUrls(props.siteUrl);
  const checks = [
    ["Cover photo", props.location.cover.src],
    ["Location page", props.location.url],
    ["Fraunces font", fonts.fraunces],
    ["Nunito Sans font", fonts.nunitoSans],
  ] as const;
  const problems: string[] = [];
  for (const [label, url] of checks) {
    const status = await fetch(url, { method: "HEAD" })
      .then((r) => r.status)
      .catch(() => 0);
    if (status !== 200) {
      problems.push(`${label} is not live yet (HTTP ${status || "error"}): ${url}`);
    }
  }
  return problems;
}
