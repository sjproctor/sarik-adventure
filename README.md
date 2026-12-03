# Sarik's Adventures

A photo-forward travel site documenting a nomadic adventure. Content (locations and
musings) lives in the codebase as MDX and is published by pushing to git; there
is no CMS, database, or user auth. The only stored data is the email signup
list, which lives in an Airtable base.

## Tech stack

- **[Next.js 16](https://nextjs.org/)** (App Router) with **React 19**
- **TypeScript**
- **[Tailwind CSS 4](https://tailwindcss.com/)** for styling
- **[Velite](https://velite.js.org/)** — type-safe MDX content collections
- **[yet-another-react-lightbox](https://yet-another-react-lightbox.com/)** — full-screen photo viewing
- Fonts: Fraunces (display) + Nunito Sans (body) via `next/font`

## Getting started

### Prerequisites

- **Node 22** (see [.nvmrc](.nvmrc)) — with [nvm](https://github.com/nvm-sh/nvm),
  run `nvm use` in the project root, or `nvm install 22` the first time.
- **pnpm 9.15.0**, pinned via `packageManager`. Rather than installing pnpm
  globally, enable [Corepack](https://nodejs.org/api/corepack.html) once and it
  will use the pinned version automatically:

  ```bash
  corepack enable
  ```

```bash
pnpm install
pnpm dev          # start the dev server at http://localhost:3003
```

`pnpm install` also activates the repo's git hooks (the `prepare` script sets
`core.hooksPath` to [.githooks/](.githooks/)) — see
[Adding photos](#adding-photos) for why that matters.

For the contact form (EmailJS) and the email signup form (Airtable), copy
[.env.example](.env.example) to `.env.local` and fill in the values (see the
comments in that file). The site runs fine without them; only the forms'
submits will fail.

Other scripts:

```bash
pnpm build            # production build
pnpm start            # serve the production build
pnpm lint             # run ESLint (incl. jsx-a11y rules)
pnpm content          # run Velite once to build content collections
pnpm optimize-images  # strip metadata + downsize photos under content/ (or specify public/)
npm run content       # rebuild the mdx file and images
```

Velite runs automatically before `dev` and `build` (wired up in
[next.config.ts](next.config.ts)), so you normally don't need `pnpm content`
by hand.

## Project structure

```
content/
  locations/      # one MDX file per place (current / next / past)
  musings/        # blog-style posts
src/
  app/
    page.tsx                  # home (hero + featured current + musings + all locations)
    locations/[slug]/         # location detail pages
    musings/[slug]/           # musing detail pages
    contact/                  # contact page ("Say Hi")
    api/signup/               # route handler that saves email signups to Airtable
    layout.tsx                # root layout, fonts, back button, footer, skip link
    globals.css
  components/     # Hero, Footer, Gallery, ContactForm, EmailSignupModal, StatusBadge, …
  lib/
    site.ts       # site-wide constants (name, description, nav links)
    content.ts    # helpers for querying/sorting locations & musings
    ui.ts         # shared card/tile pieces (tilt alternation, card props & link frame)
velite.config.ts  # content schema + output config
next.config.ts    # image hosts + Velite build hook
```

## Adding content

New posts are added in the codebase and pushed to git.

### A location

1. Create a folder for the stop's photos next to the MDX file, e.g.
   `content/locations/sun-valley-id/`, and drop the image files in it —
   straight off the phone is fine; the pre-commit hook strips metadata and
   resizes them (see [Adding photos](#adding-photos)).
2. Create `content/locations/<slug>.mdx` with frontmatter that references those
   photos by **relative path**:

```mdx
---
title: Sun Valley
slug: sun-valley-id
region: Idaho
status: current # current | next | past  (default: past)
order: 1 # sort order within a status group
cover: ./sun-valley-id/cover.jpg
coverAlt: Describe the cover image for screen readers.
coverPosition: First value is horizontal, second vertical
date: 2026-05-01
stay: Date or date range
population: Shown on the location page, comment out if not needed
county: Shown on the location page, comment out if not needed
elevation: Shown on the location page, comment out if not needed
summary: |
  A teaser shown on the main page location cards
overview: More text content about the location shown on the location page. Use | to allow line breaks.
suggestions:
  showSuggestions: true/false
  content: |
    - Thumbs up list item shown as a list
    - Another thumbs up item
albums:
  - title: Title in larger bold font
    date: 2026-07-01
    description: Text content to further describe the photo content
    gallery:
      - src: ./sun-valley-id/pic1.jpg
        alt: Required alt text
        caption: Optional caption
      - src: ./sun-valley-id/pic2.jpg
        alt: Required alt text
        caption: Optional caption
        featured: true - optional, add for photo to be featured in the main page gallery
---
```

Exactly one location should be marked `status: current` — it drives the big
featured block on the home page. Any number can be `status: next`; they fill
the "Coming up" grid, sorted by `order`.

#### Positioning cropped cover images

Covers are cropped to fill their frame, and by default the crop is centered —
which can cut off the subject (heads at the top of a portrait shot are the
usual casualty). The optional `coverPosition` frontmatter field on a location
chooses which part of the cover stays in view wherever it appears cropped (the
home-page cards and the location page's header).

It takes a CSS
[`object-position`](https://developer.mozilla.org/en-US/docs/Web/CSS/object-position)
value: first the horizontal position, then the vertical. Examples:

```yaml
coverPosition: center 30% # favor the upper third (good for faces)
coverPosition: center top # pin to the very top
coverPosition: left center # keep the left edge in view
```

Percentages pick the point of the photo to keep visible: `0%` is the top (or
left), `100%` the bottom (or right), `50%` the center. Omit the field to keep
the default centered crop.

Gallery photos are never cropped: tiles take each photo's own shape, so
portrait and landscape shots both show in full.

### A musing

Create `content/musings/<slug>.mdx`:

```mdx
---
title: On Slowing Down
slug: on-slowing-down
date: 2026-05-10
excerpt: A short blurb for the list page.
cover: ./on-slowing-down/cover.jpg # optional, relative path
coverAlt: ... # optional
---

Body goes here.
```

The full schema for both collections is defined and validated in
[velite.config.ts](velite.config.ts).

## Pages & navigation

The site is essentially one scrolling home page plus detail pages:

- **Home** (`/`) — hero, the **featured current location** (a large,
  image-forward block linking to its page) plus a matching **Most Recent
  Stay** block for the last destination we left, a **Stories & Musings** list
  (`#musings`), an **all locations** section (`#locations`) covering both
  upcoming stops and places we've visited, and an **About Us** section
  (`#about`). The hero includes a "click here"
  link that opens the **email signup modal**
  ([EmailSignupModal.tsx](src/components/EmailSignupModal.tsx)); submissions
  go through `/api/signup` to Airtable.
- **Location detail** (`/locations/<slug>`) — the full page for a single stop.
- **Musing detail** (`/musings/<slug>`) — a single blog-style post.
- **Say Hi** (`/contact`) — the contact form.

There are no standalone Locations/Musings index pages; the footer's
**Locations** and **Musings** links are anchors into the home page
(`/#locations`, `/#musings`).

There is no top header bar — site navigation (Home / Locations / Musings /
Say Hi) lives in the **footer**, rendered globally from
[layout.tsx](src/app/layout.tsx). Detail pages get a **back button**
([BackButton.tsx](src/components/BackButton.tsx)) at the top of `<main>`.

## Images

Photos are **local files committed to the repo**, colocated with the content
that uses them (e.g. `content/locations/<slug>/photo.jpg`) and referenced by
relative path in frontmatter. They pass through three stages:

1. **Commit time** — a pre-commit hook normalizes any image staged under
   `content/` (see [Adding photos](#adding-photos) below).
2. **Build time** — Velite (`s.image()` in [velite.config.ts](velite.config.ts))
   copies each photo into `public/static` with a content-hashed filename and
   returns `{ src, width, height, blurDataURL }`. `public/static` is
   git-ignored since it's regenerated on every build.
3. **Request time** — components render through `next/image`, which serves
   resized AVIF/WebP variants with a blur-up placeholder. No image host or
   API key is required.

### Adding photos

Drop photos straight off the phone into the content folder and commit — no
manual prep needed. Because the files in `public/static` are served verbatim,
a raw photo would ship its EXIF metadata, **including GPS coordinates**. The
pre-commit hook ([.githooks/pre-commit](.githooks/pre-commit)) prevents that:
any image staged under `content/` is run through
[scripts/optimize-images.mjs](scripts/optimize-images.mjs), which

- strips **all** metadata (EXIF/GPS location, timestamps, device info),
- bakes in the EXIF orientation so photos still display right-side up,
- downsizes to at most 2560px (the largest variant `next/image` generates,
  per `images.deviceSizes` in [next.config.ts](next.config.ts)), re-encoding
  JPEGs at quality 80,

and re-stages the cleaned file. The script is idempotent — already-clean
images are skipped, so nothing gets recompressed twice.

Two things the hook does **not** cover:

- `git commit --no-verify` bypasses it — avoid that flag when committing photos.
- Images outside `content/` (e.g. a new graphic in `public/`) — clean those by
  hand with `pnpm optimize-images public/<file>`.

You can also run the optimizer over everything at any time:

```bash
pnpm optimize-images              # all images under content/
pnpm optimize-images <files...>   # specific files
```

## Deployment

Pushing to `main` triggers a Vercel deploy — that's the whole publishing
workflow. The variables from [.env.example](.env.example) must also be set in
the Vercel project settings: `NEXT_PUBLIC_EMAILJS_*` for the contact form and
the server-only `AIRTABLE_*` values for the email signup form. Baseline
security headers (HSTS,
nosniff, frame and permissions policies) are applied to every route in
[next.config.ts](next.config.ts).

## Subscriber emails

When we move, subscribers get a "where we are now" email built from the
location marked `status: current`: its title, cover photo, summary, and a link
to its page. It's sent through [Resend](https://resend.com) from
`sayhi@sarikadventures.com`; replies land in the Zoho inbox. The template is
[src/emails/LocationUpdate.tsx](src/emails/LocationUpdate.tsx).

1. Deploy the new location first. The email's photo and link point at the
   live site, and both scripts warn if they aren't there yet.
2. `pnpm email:preview` opens the email in the browser.
3. `pnpm email:send` sends one `[TEST]` copy to `EMAIL_TEST_RECIPIENT` only.
4. `pnpm email:send --list` shows who would get it, without sending.
5. `pnpm email:send --for-real` emails every subscriber after you type `send`
   to confirm.

Add `--note "..."` to any of these for a personal paragraph above the
location. To unsubscribe someone, tick their `Unsubscribed` checkbox in
Airtable (add the checkbox column the first time). Who has been emailed for
each location is recorded in `.email-sends/`, so re-running never emails anyone
twice. These run locally, so `RESEND_EMAIL_SERVICE`, `AIRTABLE_READ_TOKEN` and
`EMAIL_TEST_RECIPIENT` live only in `.env.local`, not in Vercel.

## Accessibility

The site aims for **WCAG 2.1 AA**: semantic markup, a skip-to-content link,
required `alt` text on all images (enforced by the content schema), and the
`eslint-plugin-jsx-a11y` ruleset.

## Roadmap

- Photo likes/comments (private submissions; optionally surface like counts)
