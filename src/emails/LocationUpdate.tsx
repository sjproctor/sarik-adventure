import {
  Body,
  Button,
  Container,
  Font,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "react-email";

// The "we've moved" email sent to signup-list subscribers. Styles are inline
// (not Tailwind) because email clients strip <style> blocks unpredictably.
// Colors mirror the site's theme tokens in src/app/globals.css.
const color = {
  cream: "#f7f1e4",
  sand: "#e7d8bb",
  clay: "#9d5a3e",
  terracotta: "#a74c33",
  sage: "#7c8b6f",
  forest: "#3c4736",
  ink: "#2c2620",
  white: "#fffdf8",
};

const displayFont = "Fraunces, Georgia, 'Times New Roman', serif";
const bodyFont =
  "'Nunito Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

/** Width of the content column; the cover photo fills it edge to edge. */
const CONTENT_WIDTH = 552;

/**
 * Web fonts are served from our own site (public/email/fonts) rather than
 * Google Fonts: resources on a domain that doesn't match the sending domain
 * look suspicious to Gmail and other receivers. Both are the Latin subsets,
 * from Google Fonts (SIL Open Font License).
 */
export function emailFontUrls(siteUrl: string) {
  return {
    fraunces: `${siteUrl}/email/fonts/fraunces-600.woff2`,
    nunitoSans: `${siteUrl}/email/fonts/nunito-sans.woff2`,
  };
}

export type LocationUpdateProps = {
  /** Subscriber's first name for the greeting; omit for "Hi there". */
  name?: string;
  /** Optional personal paragraph written for this send. */
  note?: string;
  siteUrl: string;
  location: {
    title: string;
    region: string;
    /** e.g. "November 2026". */
    stay: string;
    /** Summary as email-safe HTML (see toEmailHtml). */
    summaryHtml: string;
    /** Absolute URL to the location page. */
    url: string;
    cover: {
      /** Absolute, email-sized image URL. */
      src: string;
      alt: string;
      width: number;
      height: number;
    };
  };
};

export function LocationUpdate({
  name,
  note,
  siteUrl,
  location,
}: LocationUpdateProps) {
  const imageHeight = Math.round(
    (CONTENT_WIDTH * location.cover.height) / location.cover.width
  );

  return (
    <Html lang="en">
      <Head>
        {/* Web fonts load in Apple Mail and iOS; Gmail and Outlook use the
            Georgia / system-sans fallbacks, which keep the same feel. */}
        <Font
          fontFamily="Fraunces"
          fallbackFontFamily="Georgia"
          webFont={{
            url: emailFontUrls(siteUrl).fraunces,
            format: "woff2",
          }}
          fontWeight={600}
          fontStyle="normal"
        />
        <Font
          fontFamily="Nunito Sans"
          fallbackFontFamily="Helvetica"
          webFont={{
            url: emailFontUrls(siteUrl).nunitoSans,
            format: "woff2",
          }}
          fontWeight={400}
          fontStyle="normal"
        />
      </Head>
      <Preview>{`We are in ${location.title}, ${location.region}`}</Preview>
      <Body
        style={{
          backgroundColor: color.cream,
          margin: 0,
          // Side padding keeps the card's rounded corners off the screen edge
          // on phones; on wider screens the card is centered anyway.
          padding: "24px 12px",
          fontFamily: bodyFont,
          color: color.ink,
        }}
      >
        <Container
          style={{
            maxWidth: `${CONTENT_WIDTH + 48}px`,
            backgroundColor: color.white,
            border: `1px solid ${color.sand}`,
            borderRadius: "16px",
            padding: "32px 24px",
          }}
        >
          <Link
            href={siteUrl}
            style={{
              fontFamily: displayFont,
              fontSize: "20px",
              fontWeight: 600,
              color: color.clay,
              textDecoration: "none",
            }}
          >
            Sarik&apos;s Adventures
          </Link>

          <Text style={{ ...paragraph, marginTop: "28px" }}>
            Hi {name?.trim() || "friend"}!
          </Text>
          {note && <Text style={paragraph}>{note}</Text>}

          <Text
            style={{
              margin: "28px 0 4px",
              fontSize: "13px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: color.terracotta,
            }}
          >
            New location posted
          </Text>
          <Heading
            as="h1"
            style={{
              margin: 0,
              fontFamily: displayFont,
              fontSize: "34px",
              lineHeight: "40px",
              fontWeight: 600,
              color: color.forest,
            }}
          >
            {location.title}, {location.region}
          </Heading>
          <Text
            style={{
              margin: "4px 0 20px",
              fontSize: "15px",
              color: color.sage,
            }}
          >
            {location.stay}
          </Text>

          <Link href={location.url}>
            <Img
              src={location.cover.src}
              alt={location.cover.alt}
              width={CONTENT_WIDTH}
              height={imageHeight}
              style={{
                width: "100%",
                maxWidth: `${CONTENT_WIDTH}px`,
                height: "auto",
                borderRadius: "12px",
                display: "block",
              }}
            />
          </Link>

          <Section style={{ ...paragraph, margin: "20px 0 0" }}>
            <div dangerouslySetInnerHTML={{ __html: location.summaryHtml }} />
          </Section>

          <Section style={{ margin: "28px 0 8px", textAlign: "center" }}>
            <Button
              href={location.url}
              style={{
                backgroundColor: color.terracotta,
                color: color.cream,
                fontFamily: bodyFont,
                fontSize: "16px",
                fontWeight: 700,
                borderRadius: "999px",
                padding: "14px 28px",
                textDecoration: "none",
              }}
            >
              See photos from {location.title}
            </Button>
          </Section>

          <Text style={{ ...paragraph, marginTop: "28px" }}>
            Hit reply to say hi. We&apos;d love to hear from you.
          </Text>
          <Text style={{ ...paragraph, margin: "0" }}>Sarah &amp; Erik</Text>

          <Hr style={{ borderColor: color.sand, margin: "32px 0 16px" }} />
          <Text
            style={{
              margin: 0,
              fontSize: "13px",
              lineHeight: "20px",
              color: color.sage,
            }}
          >
            You&apos;re getting this email because you signed up for updates at{" "}
            <Link
              href={siteUrl}
              style={{ color: color.sage, textDecoration: "underline" }}
            >
              sarikadventures.com
            </Link>
            . Don&apos;t want these anymore? Reply and let us know and
            we&apos;ll take you off the list.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const paragraph = {
  margin: "0 0 16px",
  fontSize: "16px",
  lineHeight: "26px",
  color: color.ink,
};
