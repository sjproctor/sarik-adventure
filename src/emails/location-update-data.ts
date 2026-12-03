import { getLocations, type Location } from "@/lib/content";
import { site } from "@/lib/site";
import type { LocationUpdateProps } from "./LocationUpdate";

// Cover photos are full-size (up to 2560px, ~800 KB). Email them through the
// live site's Next image optimizer instead: 1080px is 2x the email's 552px
// column for retina screens. It returns JPEG to clients that don't advertise
// WebP (e.g. Outlook desktop). `w` must be in next.config's deviceSizes and
// `q` in its qualities, or the optimizer rejects the request.
const EMAIL_IMAGE_WIDTH = 1080;
const EMAIL_IMAGE_QUALITY = 75;

/** The one location with `status: current`; throws if there isn't exactly one. */
function getCurrentLocation(): Location {
  const current = getLocations().filter((l) => l.status === "current");
  if (current.length !== 1) {
    throw new Error(
      `Expected exactly one location with status "current", found ${current.length}.`
    );
  }
  return current[0];
}

/**
 * Makes Velite's summary HTML safe to drop into an email:
 * - drops the screen-reader-only "(opens in new tab)" hint, which email
 *   clients would show as visible text since they don't load the site's CSS
 * - colors links inline to match the site, since <style> rules are unreliable
 */
function toEmailHtml(html: string): string {
  return html
    .replace(/<span class="sr-only">[^<]*<\/span>/g, "")
    .replace(/<a /g, '<a style="color:#a74c33;text-decoration:underline" ')
    .replace(/<p>/g, '<p style="margin:0 0 16px">');
}

export function getLocationUpdateProps(
  options: { name?: string; note?: string } = {}
): LocationUpdateProps {
  const location = getCurrentLocation();
  const coverSrc =
    `${site.url}/_next/image?url=${encodeURIComponent(location.cover.src)}` +
    `&w=${EMAIL_IMAGE_WIDTH}&q=${EMAIL_IMAGE_QUALITY}`;

  return {
    ...options,
    siteUrl: site.url,
    location: {
      title: location.title,
      region: location.region,
      stay: location.stay,
      summaryHtml: toEmailHtml(location.summary),
      url: `${site.url}${location.permalink}`,
      cover: {
        src: coverSrc,
        alt: location.coverAlt,
        width: location.cover.width,
        height: location.cover.height,
      },
    },
  };
}
