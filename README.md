# christiantabbah.com

Personal site for Christian Tabbah: a warm-dark, git-themed static site.
Vite + React + TypeScript, custom SVG git-graph timeline, deployed to
GitHub Pages at [christiantabbah.com](https://christiantabbah.com).

## Pages

| URL | What it is |
| --- | --- |
| `/` | Home: the recruiter-facing landing, in four screens: a README (intro and links, with what I work with beside it), the featured research block, selected work, and contact. On laptop and desktop windows each screen fills the window, scrolling snaps one screen at a time, and an arrow at the foot of each names the next section. Phones scroll normally. |
| `/research/` | The MSc research paper (EGAD) as a README: problem, what was built, results, hard parts, limits, status. Serves `public/EGAD-paper.pdf`. |
| `/projects/` | Project cards that open into README panels. |
| `/projects/url-shortener/` | Design notes for the URL shortener, as a DESIGN.md: how V1.0 works (with a diagram), its tradeoffs as a diff, what we measured and how, where it would break, what I'd change, and the Docker Swarm rebuild. Linked from its card and its selected-work row. |
| `/timeline/` | The git-graph timeline. |
| `/release-notes/` | Experiences versioned like software. Each release has its own page (`/release-notes/armenia/`) with a changelog panel, the story, photos, and playable CTFs. |
| `/about/` | Intro, milestones, hobbies, and the bucket list (`/about/#todo`). `/bucket-list/` redirects here. |
| `/secrets/` | A page locked with a password, behind a nav tab that only shows on hover or keyboard focus. See [Secrets](#secrets). |

## Commands

```sh
npm install
npm run dev       # local dev server
npm run build     # typecheck + production build into dist/
npm run preview   # serve the production build locally
npm run lint      # oxlint
```

## Editing content (no component code required)

| What | Where |
| --- | --- |
| Home README (intro and skills), selected work, contact | `src/data/home.ts` |
| Research page and the home page's research block | `src/data/research.ts` |
| Release notes: the index intro, every release, its photos and CTFs | `src/data/releases.ts` |
| Timeline entries (jobs, degrees, research, clubs) | `src/data/timeline.ts` |
| Projects list | `src/data/projects.ts` |
| Design notes (`/projects/<slug>/`) | `src/data/designs.ts` |
| Bucket list items | `src/data/bucketList.ts` |
| About intro, milestones, hobbies + captions | `src/data/about.ts` |
| Links (GitHub/LinkedIn/Instagram), email, CV path | `src/data/profile.ts` |
| Theme (all colors, fonts, spacing) | `src/styles/tokens.css` |

Hobby photos go in `public/images/hobbies/` (see the README there for
exact filenames). Project screenshots and paper figures go in
`public/images/projects/`.

Adding a timeline entry: append an object to `src/data/timeline.ts`, and the
graph lays itself out (lanes, curves, label rows) from the dates. When a new
month starts, bump `TIMELINE_NOW` in the same file so open branches extend.

The research numbers in `src/data/research.ts` are quoted from the paper
(`public/EGAD-paper.pdf`), with its plot index
(`EGAD_Code/EGAD_plotting/PLOTS.md`) behind the ones that only appear in a
figure; keep them in sync with the paper when it changes.

## Release notes

A release is an object in `src/data/releases.ts`. Its `slug` is the URL
segment and the photo folder name; its `date` (year-month) becomes the
version, `v2026.08-armenia`. Drafts (`draft: true`) never render.

Publishing a new one takes two steps:

1. Remove `draft` (or add the object) in `src/data/releases.ts`.
2. Copy `release-notes/armenia/` to `release-notes/<slug>/` and update the
   `<title>`, description, canonical/OG URLs, and `data-release="<slug>"`.
   Vite picks the folder up by itself; no config change.

Photos go in `public/images/releases/<slug>/` and are listed per section
(`photos: [{ src, alt, caption }]`). A listed photo whose file isn't there
yet shows a dashed placeholder in `npm run dev` and renders nothing in the
production build, so a page can ship before its photos. Convert phone
photos with `python3 scripts/release-photo.py IMG.HEIC public/images/releases/<slug>/name.jpg`:
it fixes orientation and color, resizes, and strips the metadata (GPS
included). Details in `public/images/releases/README.md`.

CTFs are listed per section (`ctfs: { intro, items }`). The flag never
ships: store its SHA-256 from `node scripts/flag-hash.mjs 'flag{...}'`,
and put downloadable files in `public/ctf/<slug>/`.

## Design notes

A project can have a long-form design doc at `/projects/<slug>/`. Its
content is an entry in `src/data/designs.ts`, built from a few kinds of
section (parts with a diagram, decisions as a diff, a results table, a
ranked list, a plain list, a side-by-side table, and titled points).
Publishing one takes three steps, listed at the top of that file: add the
entry, point the project's `writeup` (and a short `writeupLabel`) at the
page in `src/data/projects.ts`, and copy `projects/url-shortener/` to
`projects/<slug>/`. Vite picks the folder up by itself. Diagrams are drawn
in `src/components/projects/Schematic.tsx` with the schematic color legend.

## Secrets

There is no server to check a password, so `/secrets/` is encrypted instead.
`src/data/locked-page.json` holds the page as AES-256-GCM, under a key made from
the password with 3 million rounds of PBKDF2-SHA-256, and the browser
decrypts it. Neither the password nor a hash of it is in this repo. A
Content-Security-Policy, added at build time in `vite.config.ts`, only lets
the page run its own scripts and load files from this site.

To change the page or its password, keep the original HTML outside this
folder (everything in here is public) and run:

```sh
node scripts/lock-page.mjs ../page.html   # asks for the password
```

Then commit `src/data/locked-page.json`. The HTML has to be self-contained; the
script lists anything that would be blocked.

Anyone can download the encrypted copy and guess at it for as long as they
like, and old copies stay in the git history, so the password is the whole
defense. Several unrelated words beat one short one.

## Deployment

Every push to `main` builds and deploys via `.github/workflows/deploy.yml`.
One-time setup on a new repo:

1. Push this repository to GitHub.
2. Repo → Settings → Pages → Source: **GitHub Actions**.
3. Custom domain `christiantabbah.com` (the `public/CNAME` file keeps it
   pinned); DNS needs the usual four GitHub Pages A records + `www` CNAME.
4. Confirm `repoUrl` in `src/data/profile.ts` so the footer's
   "built from `<hash>`" easter egg links to the right commit.

## OG image

`public/og.png` is generated (not hand-made). To regenerate after a redesign:

```sh
npm i --no-save satori @resvg/resvg-js
node scripts/generate-og.mjs
```
