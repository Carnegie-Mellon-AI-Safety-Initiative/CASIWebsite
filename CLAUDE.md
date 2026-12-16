# CLAUDE.md

This file gives guidance to Claude Code (claude.ai/code) for work in this repository.

## Project Overview

This is the static website for the Carnegie Mellon AI Safety Initiative (CASI).
It is one page with six screens: Home, About, Programs, Calendar, Blog, and Team.
JavaScript switches the screens. There is no build step and no package manager.

The page comes from a design prototype. A design tool produced it, and an unpack
step turned the single-file bundle into real files.

## Architecture

- `index.html` — the whole site. It holds the markup, the CSS, and the page data.
- `support.js` — the prototype template runtime. It reads the custom markup.
- `image-slot.js` — an image component that the runtime uses.
- `vendor/` — React 18.3.1 and React DOM, served locally, not from a CDN.
- `assets/` — photos, logos, team portraits, and the Aileron fonts.
- `assets/brand/` — the CASI logo files and the favicon.
- `.nojekyll` — stops GitHub Pages from running Jekyll on the files.

### The template runtime

`index.html` uses custom markup that `support.js` interprets:

- `<sc-for list={{ items }} as="item">` — repeat for each item.
- `<sc-if value={{ cond }}>` — render only when the condition is true.
- `{{ expression }}` — insert a value.
- `data-bg="path"` — set a CSS `background-image`.
- `<x-dc>` — the root of the template.
- A `<script type="text/x-dc">` block at the end of the file holds the page data
  and the state class. Edit content there, not in the markup.

To change text or content, edit `index.html` by hand. The design tool is no
longer in the loop.

### Fonts

- Aileron — self-hosted in `assets/fonts/`. Headings, labels, and buttons.
- DM Sans — loaded from Google Fonts. Body copy.

Use only these weights. Aileron is the display typeface. DM Sans is the body
and functional typeface.

| Typeface | Weight        | Use                                                   |
| -------- | ------------- | ----------------------------------------------------- |
| Aileron  | Light (300)   | Secondary headings: supporting card titles, blog post titles |
| Aileron  | Regular (400) | Hero titles (Home, About), page titles, section headings, primary program card titles |
| Aileron  | Bold (700)    | Prominent statements, Risks and Approach titles |
| DM Sans  | Regular (400) | Body text, nav links, metadata (tags, categories, dates)     |
| DM Sans  | Bold (700)    | Emphasis, links, buttons, structural labels, active nav      |

- Structural labels ("01", Our Mission, Past Events) use DM Sans 700, 15px, `#437FD5`.
- Metadata (event tags, blog categories, dates, authors) uses DM Sans 400.
- Nav labels reserve their bold width (`data-nav-label`), so the active state does not shift the layout.
- Do not use semibold (600) or black (900) for either typeface.

Type scale. Use only these sizes. Make distinctions with weight, color, and
spacing, not with new sizes.

| Token     | Size                       | Use                                           |
| --------- | -------------------------- | --------------------------------------------- |
| Display   | `clamp(36px,4.2vw,56px)`   | Home and About hero titles                    |
| Heading 1 | `clamp(32px,3.2vw,42px)`   | Page titles, program detail titles            |
| Heading 2 | `clamp(24px,2.4vw,32px)`   | Section headings, statements (event day: 32px)|
| Heading 3 | 22px                       | Card titles, newsletter title                 |
| Intro     | 24px                       | Program detail introductions                  |
| Lead      | 20px                       | Page introductions, prominent supporting text |
| Body      | 17px                       | Body text, FAQ, primary buttons               |
| Small     | 15px                       | Nav, labels, secondary buttons, captions, footer |
| Metadata  | 13px                       | Tags, categories, dates                       |

### Colors

Use only the identity palette. Do not add near-duplicate shades.

| Color     | Name        | Use                                                        |
| --------- | ----------- | ---------------------------------------------------------- |
| `#ECEDEF` | Paper       | Page background, event and blog cards                      |
| `#FFFFFF` | White       | Cards, text on dark backgrounds                            |
| `#0D030C` | Ink         | Primary text, dark buttons, the logo, button hover         |
| `#2E2C3E` | Slate       | Secondary text, page titles, icons, dark panels            |
| `#437FD5` | Blue        | Accent: structural labels, numbers, links, FAQ arrows      |
| `#B7D0E8` | Light blue  | Section backgrounds, What We Organize circles, tags        |
| `#CCCEF2` | Lavender    | Program cards, Programs hero, tags                         |
| `#C3D4C7` | Sage        | Newsletter and What We Organize circle gradients, tags     |
| `#A4B6B6` | Grey-green  | "Programs We Offer" background, bullets on dark panels     |
| `#CCCBD6` | Grey-lilac  | Fallback for unknown event tags and blog categories (2 uses) |

Exceptions (keep as they are):

- The About hero gradient (`#518BD3` → `#7397F1` → `#B7D0E8` → `#ECEDEF`).
- The fade steps inside gradients, borders (`#DFE1E4`, `#BEC3CA`), and hover tints.
- The About fellowship card hover shapes (`#A1C6EA`, `#C7C8F2`, `#BDCFC1`).

## Local Development

Serve the repository root. Do not open `index.html` as a file, because the
runtime needs HTTP.

```bash
python3 -m http.server 4399
# then open http://localhost:4399/
```

## Deployment

- GitHub Pages serves the site at the custom domain cmuaisafety.com.
- The `CNAME` file holds the domain.
- The default branch is `main`. A push to `main` publishes the site.
- There is no build step and no CI.

## External Services

- Blog posts live on Substack: https://carnegieaisafety.substack.com/
  The Blog screen reads the feed at https://carnegieaisafety.substack.com/feed
  This repository holds no blog post pages.
- The Calendar screen reads a public Google Calendar iCal feed.
  Calendar ID: `c_30fd9569f750ccfb1d8fcacd354e814213f016626f94a1848b8dee1a07e06513@group.calendar.google.com`
  The template also accepts a `gcalApiKey` prop for the Google Calendar API.
- Contact email: casi@andrew.cmu.edu

## Old URLs

Do not break a URL that the site published before. Other sites, emails, and
posters link to these URLs.

- Keep every old page file (for example `policy-hackathon-s26.html`). Each one
  is a small redirect page. It sets the target in four places: the `canonical`
  link, the `meta refresh`, the `location.replace` script, and the fallback link.
- Send each old URL to the most specific new location, not to a general screen:
  - An event: `/#events/<Google Calendar event id>`.
  - A program: `/#descriptions/<section id>` (`ai-alignment`, `ai-governance`).
  - A blog post: its Substack post URL.
- Before you remove or rename a page, a screen key, a section `id`, or an
  asset path, add a redirect for the old location. Then update the redirect
  pages that point to it.
- Do not change the screen keys in `pageKeys` or the program section ids.
  Redirect pages depend on them.
- When you add a new page or a new linkable location, treat its URL as
  permanent.

## Notes

- `design_handoff_casi_website/` holds the original design bundle and the
  handoff README. `.gitignore` excludes it. Keep it out of the repository.
- `blogs/` holds draft Markdown for Substack posts. It is not published.
