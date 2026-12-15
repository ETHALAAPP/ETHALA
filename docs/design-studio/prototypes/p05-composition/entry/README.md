# P05 entry — `/welcome` after Gate B (proposed, not shipped)

`welcome.html` is the Gate B refinement of the entry, built code-led in « Le Fil ». It answers three Gate B
decisions of 2026-12-11 (`docs/design-studio/GATE-B.md` §9):

- **Q2 (entry art):** `welcome-woman-dogs-cat-transparent.webp` stays the signature hero picture. The two
  journeys follow in an editorial composition joined by the thread, with a narrative draw.
- **Q3 (role choice):** the choice is offered on the welcome screen itself, before an account exists.
  `/start` becomes the second half of this page.
- **Finish bar:** « sans sophistication superflue ». The page has one motion, one thread, two chapters and no
  decoration beyond those.

Requirement addressed: **OWN-001** (welcome and role choice, existing art, both account actions and the
language switch reachable). SIT-001 (`/sitter/start`) is not part of this page.

## Composition

| Part | What it is | Facts |
|---|---|---|
| Header | Logo + wordmark (Accueil), language switch | The switch is a real link (`?lang=ar` / `?lang=fr`). |
| Hero | `entry.title` in two weights, `entry.subtitle`, « Ouvrir un compte » (teal pill), « Se connecter » (outlined pill) | The picture sits whole above the fold on desktop, leaving a strip where the thread starts to fall. |
| Journeys | `start.choose` + `register.intro`, then two chapters, each on its space's ground: owner `#F5E7D6`, sitter `#E3EEE9`, offset on the 12-column grid (1–9, 4–12) | Each chapter's only control is the 56 px round teal arrow, named by its title (`aria-labelledby`). Art: `journeys/owner` (a dog and a cat with their bowl), `journeys/sitter` (a person filling a dog's bowl). Never mirrored. |
| Thread | One terracotta path, computed from the real positions of the pictures: her hand → one loop in the free columns → under the paws to the **bowl** → into the **scoop** in the sitter's hand | Layers: grounds < thread < art < copy (opaque blocks). It never crosses a line of text or a control (checked at every size). |

On phones and tablets (< 1024 px) the page is one column. The art comes before the copy in each chapter and
rises out of its band. The thread keeps to the free margin at the end side: it leaves the hero picture on its
free side, passes behind the animals to the bowl and out under their paws, then reaches the scoop. In French
it arcs over the sitter's head; in Arabic it comes straight from the margin, because the scoop stays on the
picture's left.

Type: every size is a token from `../shared/system.css`. The Persuade tier is used on this page only: `--fs-display` (`--fs-display-m` under 1024 px), `--fs-persuade-2`, `--fs-persuade-3` and `--fs-lead`. Controls use `--fs-h3` and `--fs-ui`. Contract §2.1.

## Motion: « Passer le fil »

The thread draws a section at a time as the reader arrives.

- On load it falls from her hand to just above the fold, which invites the reader to scroll.
- It then reaches the loop when the journeys' title enters the top 78 % of the viewport, the bowl with the
  owner chapter, and the scoop with the sitter chapter.
- Easing is `cubic-bezier(0.65, 0, 0.35, 1)`. Each section takes 420–1100 ms, in proportion to its length.
  A new target retargets from the current point and never restarts.
- A reader who jumps past the sitter chapter finds the thread whole.
- The art starts visible: only a 12 px rise (with opacity 0.55 → 1 for the chapter pictures), on `transform`
  and `opacity`.
- It runs **once per session** (`sessionStorage` `ethala.p05.entry.thread`). Once the whole thread is drawn,
  reloads show it at rest.
- **Reduced motion** (system setting or `?motion=reduce`): drawn at rest, no rise.
- Without `IntersectionObserver` or WAAPI: drawn at rest.
- No control waits for the motion.

The « Rejouer le fil » button is prototype chrome: it clears the session flag and reloads.

## Honesty

« Ouvrir un compte », « Se connecter » and the two arrows lead outside this prototype. They announce where
they would go in a polite live region and navigate nowhere. Choosing a journey **creates nothing**: in the
app the choice is carried into the account opening (`/register?start=owner|sitter`), which the parent decides
in Phase 08. Starting a sitter profile still does not switch the active space.

Composed strings (not in `fr.json` / `ar.json`, to be reviewed by a translator):
- the four announcements in `NEXT` (FR + AR), for example « Dans l'application : ouverture du compte, puis la
  description de votre besoin. Ce choix ne crée rien ici. »;
- « Aller au contenu » / « الانتقال إلى المحتوى » (skip link) and « Rejouer le fil » (chrome).

Every other string is the app's own: `entry.title`, `entry.subtitle`, `welcome.createAccount`,
`welcome.signIn`, `start.choose`, `register.intro`, `start.owner.*` and `start.sitter.*`.

## Checks: `capture.cjs`

```bash
NODE_PATH=$(npm root -g) node docs/design-studio/prototypes/p05-composition/entry/capture.cjs
```

The script covers:

- **Full-page and first-viewport shots.** Widths 1440, 1280, 1024, 768, 390 and 320, in FR and AR. Reduced
  motion at 1440. Forced colours at 1440 and 390.
- **For every shot.** Console errors, horizontal overflow, whether any point of the thread falls within 4 px
  of a heading, a paragraph or a control, and every control under 44 × 44 px.
- **Filmstrips.** `film-1440-fr`, `film-390-fr` and `film-1440-ar`: frames at load (`-a1…a4`) and after
  scrolling to the journeys (`-b1…b4`).
- **Reload.** In the same session the draw is not replayed once it has been completed.

Result on 2026-12-11: 12/12 shots clean (no error, no overflow, no crossing, no small target). The
filmstrips show the fall on load, then the loop, the bowl and the scoop in order. After a completed draw,
a reload shows no animation.

## Not proven here

- Real devices, Safari and Firefox (Chromium only).
- The thread's appearance under forced colours varies between full-page and viewport captures. The controls
  keep a 2 px `LinkText` edge in both.
- Production image derivatives of the hero master (1327 × 1014) are a Phase 08 task. This prototype loads the
  master with `fetchpriority="high"`.
