# agentcraft — handoff notes for Claude Code

This file carries over everything from a long claude.ai conversation (Dec 2026)
in which this site was designed, built and debugged. Read it before changing
anything. The owner writes in Chinese; reply in Chinese.

## What this is

A Chinese-language guide site, **agentcraft**, teaching AI agents from first use
to engineering practice (25 chapters, principles, 3 appendices), with an
interactive homepage. Deployed to GitHub Pages under the base path `/agentcraft`.

- Repo: `JojunY/Agentcraft` (renamed from `chess`; capital A). Live site:
  https://jojuny.github.io/Agentcraft/ — the deploy workflow takes the base path
  from the repo name, so it is `/Agentcraft` in production (paths are
  case-sensitive; `/agentcraft` 404s there).
- Stack: Astro 5 static site, content collection (glob loader), vanilla TS.
- No framework UI, no CSS framework.

## Layout

```
content/guide.md            SOURCE of all chapter text (one big file)
scripts/split-guide.mjs     `npm run split` → src/content/chapters/*.md
src/content/chapters/*.md   GENERATED — never edit by hand, edit content/guide.md
src/pages/index.astro       homepage: hero, loop story, 7 widgets, contents
src/pages/ch/[slug].astro   chapter page (+ inline checklist script)
src/layouts/Base.astro      head, fonts, page-turn transitions, theme script, footer
src/scripts/landing.ts      homepage logic: story, edge light + drawer, widgets
src/scripts/silk.ts         WebGL silk background
src/components/SilkPearl.astro  chapter pages: pearl (theme switch + progress ring) and night sweep
src/styles/global.css       tokens, layout, view-transition keyframes
src/styles/home-silk.css    homepage styles (edge light, drawer, widgets)
src/styles/reading.css      chapter reading styles, paper/night themes
src/lib/url.ts              u() — prefix every internal link with the base path
tools/audit/                Playwright test scripts (see "Testing")
.github/workflows/deploy.yml  Pages deploy
```

Rules that bit us before:
- **Edit text in `content/guide.md`, then `npm run split`.** Editing the
  generated chapter files is undone by the next split.
- **Every internal link goes through `u()`**; the site lives under `/agentcraft`.
  Build locally with `SITE_BASE=/agentcraft npx astro build` to catch base-path bugs.
- **Chinese quotation marks “ ” only.** Straight `"` next to Chinese gets turned
  the wrong way by smart quotes (”…”). Same for any new copy in .astro/.ts.

## Design (chosen by the owner after many rounds — don't drift)

- Direction "J — silk": a WebGL silk shader background, original palette
  wine / rust / apricot / cream. Earlier blue "compass" design was rejected as 太土.
- Fonts: Noto Serif SC (display), Instrument Serif italic (numerals),
  Poppins 600 (wordmark "agentcraft"), JetBrains Mono, system CJK sans for body.
- Chapter pages: paper (day) and night reading themes, switched by the **silk
  pearl** (bottom-right orb with a reading-progress ring); the switch plays a
  silk sweep across the screen. Stored in `data-reading` on `<html>`.
- Page turns: cross-document View Transitions, direction from `data-order`.
- Chapter outline (2026-12-18): at >=1200px a sticky "本章大纲" sits left of the
  text (`.ch-outline` in `[slug].astro`, styles in reading.css) and marks the
  section being read with `aria-current="location"` once its heading passes 30%
  of the screen height; clicking jumps there. Below 1200px (phones, landscape
  phones, iPad) the folding "本章 N 节" list above the text is used instead.
  Only chapters with 3+ sections have either.

### Homepage loop story ("Agent 是一个循环")
10 steps of an agent fixing a login bug, with an **agent window**:
- Desktop (≥960px): sticky side panel, vertically centred
  (`top: max(.75rem, calc(50vh - 270px))`).
- Phone (<960px): bottom **two-layer drawer** — peek (title bar + one-line
  "now" + `N/10 ⌃` counter) and open (context grid + all 10 log rows). Tap the
  handle/bar/now-line or drag/flick. One-time lift hint per visit.
  The owner rejected: an auto-growing drawer, a 3-snap drawer, a stacked
  "second card" edge, and anything resembling the iOS Dynamic Island.
- **Height is fixed**: all 10 rows are reserved from the start; future steps are
  ghost bars made of the real text set invisible, so nothing ever resizes.
- Glow + drawer appear when step 1 is past 50% of the screen and go away once
  step 10 has scrolled ~22% from the top. The log and the light both treat a
  step as current once its top passes 60% of the screen height.

### Edge light (the owner's favourite detail)
"Ambient light" like Mercedes E-class cabin lighting, built **exactly like the
drawer's top edge**: 1px line in the full colour + `34px` soft glow
(inset `box-shadow`, two masked copies for two colours). Colours per actor:
you #fbefe3, model #c7a8ff, tool #ff8a4c, fail #ff6159, pass #a8e6bd.
- Scrolling toward the next step, its colour **rises from the bottom** (phone)
  or **spreads out of the side panel** round the frame (desktop, conic masks
  centred on the panel, `--ga`/`--ox`/`--oy`). Boundary drifts slowly when idle.
- Blinks on the failed test and the passing check.
- Enter: drawer rises → its top lights → light flows up both sides (desktop:
  out of the panel). Exit reverses, quicker. Reduced motion: plain fades.
- Rejected along the way: spinning conic "跑马灯", two WebGL glow versions,
  a lighter-core variant, a "breathing" brightness. Do not bring these back.

## Testing (how bugs were found)

Playwright (Python). WebKit is the closest thing to iOS Safari here.
```
pip install playwright && python -m playwright install webkit chromium
SITE_BASE=/agentcraft npx astro build --outDir dist-audit/agentcraft
(cd dist-audit && python3 -m http.server 4330) &
mkdir -p audit-out/w
python3 tools/audit/crawl.py webkit-iphone      # also webkit-se, webkit-desktop, chromium-desktop
python3 tools/audit/widgets.py iphone           # and: desktop  (24 / 23 checks)
python3 tools/audit/fixes.py                    # 20 regression checks for past fixes
```
crawl.py: every page → JS errors, failed requests, horizontal overflow, wide
elements, unnamed controls, broken images; writes audit-out/<profile>.json.
Last full run: 30 pages × 4 setups clean; widgets 23/23 both; fixes 20/20.
WebGL in headless needs Chromium flags
`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`.
If the WebKit download is blocked (cloud sandbox), swap `p.webkit` for
`p.chromium` in a copy of the scripts; under Chromium, crawl.py then flags the
links inside the closed "本章 N 节" `<details>` as unnamed (empty `innerText`),
which is a false positive.
`tools/audit/relink.py <build> <dest>` turns a `SITE_BASE=/` build into a folder
with relative links (used to publish claude.ai previews).

## Bugs already fixed (don't reintroduce)

- iOS safe areas: `viewport-fit=cover`; drawer closed position and drag include
  `env(safe-area-inset-bottom)` (probe element in landing.ts); pearl, footer,
  landscape side margins (`--side`) clear notch/home indicator.
- WebGL context loss (iOS backgrounding): silk, pearl orb and sweep rebuild on
  `webglcontextrestored`. Pearl runs one rAF loop at ~30fps.
- All `:hover` rules wrapped in `@media (hover: hover)` (sticky hover on iPhone).
- Open drawer: `overscroll-behavior: contain`, `max-height: 88dvh`; off-screen
  drawer is `inert` on phones; it closes when the story scrolls away.
- Hero headline sized to its column (overflowed at 1280–1440 and at 320px).
- Long URLs wrap in prose; ch24 checklist is tickable, saved per chapter, clearable.
- Sliders labelled with `<label for>` (the `<output>` inside stole the label).
- Option groups (role=radio) support arrow keys, one tab stop each.
- Skipped page-turn transitions no longer surface as errors.
- Flip cards: hidden face inert; "全部翻面" label reflects the next action.
- Silk background is redrawn on resize/rotation (with reduced motion it used
  to stay blank until the next scroll).
- Homepage init order (2026-12-14): `initGlowSheet()` runs before `initStory()`
  so it hears the first `loop:step`, and its first `measure()` runs last;
  reloading or coming Back mid-story used to leave the drawer at 0/10, light off.
- Hero headline clears the header on 320px and landscape phones; nav labels
  don't wrap one character per line.
- Drawer handle also opens on a plain click (`e.detail === 0`): keyboard,
  VoiceOver/TalkBack, switch and voice control.
- Focus rings: on paper they use the link colour (2:1 before); on the figure
  cards they take the button's own colour (dark on light cards, cream on the
  dark fourth card). Night pager hover label stays readable.
- A chapter restored from the back/forward cache picks up a theme switched on
  another page (`pageshow`).
- 432 straight quotes → “ ” (source and generated).

## Content reviews

`docs/reviews/2026-12-13-*.md`: three expert reviews (facts checked against
primary sources, omissions, readability, filler). All "必须修改" and "建议修改" items
were applied on 2026-12-13, except: Cowork is not named (described as the Claude
app taking on longer tasks). `docs/reviews/2026-12-14-content.md`: full re-read;
all of it applied (22.2 sandbox now hides `~/.ssh` and cloud credentials by
default, Plan mode not strictly read-only in the glossary, async tools in 25.3
and the timeline, 1M tokens only for the four current models). Re-check facts against the docs before the next
"截至" update.

## Still to do

Optional: for a lowercase URL, rename the repo to `agentcraft`; nothing in the
code needs to change (every push to main deploys via GitHub Actions).

Real-device checks still open (only emulated so far): the drawer above the
iPhone home indicator and recovery after app switching; the chapter outline
on a real wide desktop browser (Safari included) with VoiceOver.

## Conventions

- Owner is on iPhone (iOS) and a desktop browser; test both.
- Commits end with the trailer lines
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and the session link.
- Commit messages explain what the user sees and why, not just the diff.
