# GitHub Wrapped

Your year in code, told in the style of Spotify Wrapped. Type any GitHub username and you get a full-screen, tap-through story with 10 animated slides. The app picks one of nine animation styles from how you code, and the story ends with a share card you can download as a PNG.

```
npm install
npm run dev        # http://localhost:3000/?u=demo
```

## How to use it

- `/?u=<username>` works for anyone, with no setup.
- `&theme=contour|iso|pop|swiss|neon|arcade|zine|blueprint|holo` forces a style. Without it, each lookup plays in a random style.
- **Story controls:** tap the right side for the next slide and the left side to go back. Hold anywhere to pause. Slides move on by themselves every 7 seconds.
- **Keyboard:** ← and → to move, Space to pause, Esc to close.

## Styles and personas

Each lookup plays in a random style. Separately, the first rule that matches the user's year decides their persona. These rules live in `pickPersona` in `lib/github.ts`.

The table's style column lists the style each persona is associated with in the data; the story no longer uses it.

| Persona | Rule | Style | How slides enter |
|---|---|---|---|
| The Quiet Year | fewer than 30 contributions | Zine | page slapped down with a spring |
| The Reviewer | reviews ≥ 20 and ≥ 60% of commits | Swiss | hard sideways wipe |
| The Weekend Goblin | ≥ 33% of contributions on Sat/Sun | Neon | blur-fade |
| The Streak Keeper | streak of 30 days or more | Pop | circle wipe that grows from where you tapped |
| The Machine | 2,000+ contributions | **Iso** | cube turn; isometric skyline |
| The Polyglot | 4+ languages with ≥ 8% share each | Zine | page slap |
| The Sprinter | best month holds ≥ 25% of the year | Pop | circle wipe |
| The Bug Hunter | issues ≥ 20 and ≥ 50% of commits | **Arcade** | pixel iris wipe |
| The Rising Star | top repos have 500+ stars in total | **Holo** | shine-in |
| The Architect | PRs ≥ 50 and ≥ 30% of commits | **Blueprint** | drawn in top to bottom |
| The Steady Builder | none of the above | **Contour** | melt (blur and saturate in) |

Users can switch styles at any time with the style button at the top, or on the last slide.

## Sharing

The last slide draws the card as a 1080 × 1920 PNG in the chosen style. "Share my card" passes the picture to the device's share sheet where the browser supports it. The platform buttons (X, LinkedIn, WhatsApp, Instagram, Facebook, Reddit, Telegram) copy the picture and open the platform, because their web composers cannot receive a picture from a site (for Instagram the picture is downloaded, since its site only takes uploads). If copying is not allowed, the picture is downloaded instead.

**Iso** turns your contribution calendar into an isometric city (53 weeks × 7 days, heights by √count). The weekday and month charts become isometric towers, and streak days stack up as cubes. Slides turn like the faces of a cube. The renderer is `app/iso.tsx`, plain SVG prisms with no 3D library.

**Arcade** is an 8-bit game screen: pixel type with hard shadows, "LV 03" labels, a starfield or blue sky, a bobbing invader, a spinning coin, a brick ground with an INSERT COIN ticker, a pixelated avatar, and a stepped iris wipe that opens from where you tap.

**Blueprint** is a technical drawing: a grid, lines that draw themselves, outlined numbers and a title block.

**Holo** is holographic foil: an iridescent wash, chrome numbers, a moving sheen and twinkling sparkles.

**Contour** is modelled on Spotify's 2026 Wrapped:

- a charcoal #1F1F1F card with colour bands coming in from the edges
- the bands warped into topographic shapes by an SVG noise filter, then blurred and grained
- a quiet middle for the text
- condensed italic capitals, with one flat accent per slide (coral, lime or lavender)
- shapes that morph slowly and pulse on a beat

The colour bands are close readings taken from Spotify's press images, not official values.

Each style has its own fonts, palettes, spring tuning, text reveal (rise, glow or typewriter), slide-enter transition and moving background:

- **Pop:** spinning bursts and a tilted marquee band
- **Swiss:** a grid and a red disc
- **Neon:** pulsing glow orbs and outlined marquee text
- **Arcade:** starfield, pixel sprites and a brick ground
- **Zine:** halftone dots, tape and paper grain

Every style shows each user one demo: `demo-streak`, `demo-reviewer`, `demo-goblin`, `demo-machine`, `demo-polyglot`, `demo-sprinter`, `demo-architect`, `demo-star`, `demo-hunter`, `demo-steady` and `demo-quiet`. Plain `demo` gets Contour.

### Adding a style

1. Add the id to `ThemeId` and `THEME_IDS` in `lib/types.ts`.
2. Add one entry to `THEMES` in `app/themes.tsx`, reusing an existing `enter`, `text` and `decor`.
3. Optional: add a new `decor` case in `Decor`, or a new `enter` case in `enterVariants` in `app/story.tsx`.
4. Optional: point a persona at it in `pickPersona`.

## Design notes

The layouts borrow from what worked in Spotify Wrapped:

- **Type as form:** each hero number or word is fitted to the slide width.
- **Bold type on flat colour:** a numbered label sits at the top of every slide.
- **Interactive reveals:** repo cards flip over one by one, and the PR/review mix prints out as a receipt.

All fonts are bundled through `@fontsource`, so nothing is loaded from Google, and the share card's PNG keeps the right fonts.

## Data sources

| Setup | What you get |
|---|---|
| `GITHUB_TOKEN` on the server (a token with no scopes is enough) | GraphQL: daily calendar, commits/PRs/reviews/issues, top repos by commits, languages weighted by commits |
| No token | Calendar read from `github.com/users/<u>/contributions` plus anonymous REST for repos and languages. No "mix" slide. Limited to 60 REST requests per hour per server IP |
| `demo*` usernames | Made-up years, no network needed |

Copy `.env.example` to `.env.local` to set it.

Built-in protection: results are cached in memory for 10 minutes per user, and the server allows about 20 uncached lookups per minute per IP.


## Deploy on Vercel

1. Put this folder in a GitHub repo (or run `npx vercel` in it).
2. On vercel.com: **Add New > Project**, import the repo. Vercel detects Next.js; keep the default build settings (`npm install`, `next build`, output handled automatically).
3. Under **Environment Variables**, add `GITHUB_TOKEN` (optional, recommended):

| Name | What it is | Where to get it |
|---|---|---|
| `GITHUB_TOKEN` | Recommended. Personal access token with no scopes, for full-year data and a higher rate limit | github.com/settings/tokens > Generate new token (classic), tick nothing |

4. Deploy. Then open `/?u=demo` and `/?u=<a real username>` to check.

## Files

- `lib/types.ts`: shared types and theme ids
- `lib/github.ts`: GraphQL and scrape fetchers, calendar parser, stats, persona and style pick, demo data
- `app/api/wrapped/route.ts`: `GET /api/wrapped?u=` (cache and limiter)
- `app/themes.tsx`: `THEMES` and the animated backgrounds
- `app/story.tsx`: the story player, the 10 slides, transitions and share card
- `app/page.tsx`: landing page, loading screen and routing
- `scripts/parser-test.ts`: `npm test`, which checks the calendar parser

## What has not been tested

The build sandbox blocks github.com and Google Fonts. Two things have never run against real GitHub:

- the GraphQL query
- the calendar parser (tested only on hand-written HTML shaped like GitHub's)

Try a real username first after you deploy.
