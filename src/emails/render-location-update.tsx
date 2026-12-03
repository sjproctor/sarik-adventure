import { render, toPlainText } from "@react-email/render";
import { LocationUpdate, type LocationUpdateProps } from "./LocationUpdate";

/** Renders the email to its HTML and plain-text parts (send both). */
export async function renderLocationUpdate(
  props: LocationUpdateProps
): Promise<{ html: string; text: string }> {
  const html = await render(<LocationUpdate {...props} />);
  return { html, text: toPlainText(html) };
}

/**
 * The email points at the LIVE site, so a location (or a new cover photo)
 * that hasn't been deployed yet shows a broken image and a 404 link. Returns
 * a message for each URL that isn't serving yet; empty means all good.
 */
export async function findUnreachableLinks(
  props: LocationUpdateProps
): Promise<string[]> {
  const checks = [
    ["Cover photo", props.location.cover.src],
    ["Location page", props.location.url],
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
