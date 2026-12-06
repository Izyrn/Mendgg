# Mend.gg — browser motion-graphics studio for Minecraft & gaming creators

Next.js 15 · TypeScript · Tailwind 4 · Konva (react-konva) · Remotion · FFmpeg (bundled with Remotion)

```bash
npm install
npm run dev            # http://localhost:3000
npm run remotion:studio  # optional: inspect the render composition
```

## Pages
| Route | What |
|---|---|
| `/` | Home with live template previews |
| `/templates` | Template library: search, category filter, hover-to-play |
| `/studio?template=<id>` · `?project=<id>` | Editor |
| `/pricing` | Plans (checkout not wired — see below) |
| `/dashboard` | Saved projects + export history |
| `POST /api/export` | Server render → MP4 / WebM / MOV |

## Architecture
```
src/lib/types.ts            Project → Scene → Layer → Keyframe data model (plain JSON)
src/lib/animate.ts          easing + keyframe interpolation (pure)
src/lib/particles.ts        deterministic particles (pure function of time)
src/lib/templates/          kit.ts (layer builders) · archetypes.ts (15 layouts) · catalog.ts (templates)
src/components/stage/       SceneStage.tsx — ONE Konva renderer used by the editor, previews AND Remotion
src/components/studio/      Timeline, Inspector, LeftPanel (layers/elements/assets), Scenes bar, Export dialog
remotion/                   Composition that renders the same SceneStage frame-by-frame
src/app/api/export/route.ts Spawns `remotion render` with per-format codec flags
```
Because the editor and Remotion share `SceneStage`, what you see is what gets rendered. Files that Remotion
bundles (`src/components/stage`, `src/lib`) use **relative imports only** (no `@/` alias, no `next/*`).

## Editor features
Drag-and-drop layer reordering · move/resize/rotate on canvas · timeline clips (drag, trim) · keyframes on
x / y / scale / rotation / opacity / width / height with 8 easings (auto-key when a property is animated) ·
undo/redo · scenes (add/duplicate/reorder/length) · uploads (images, 64×64 Minecraft skins) · item icon pack ·
particles · fonts · gradient / solid / image / transparent backgrounds.
Shortcuts: `Space` play · `←/→` frame step · `Ctrl+Z/Y` undo/redo · `Ctrl+D` duplicate · `Del` delete.

## Minecraft skins & renderer
- **Upload** a skin PNG (64×64, 64×32 or HD 128/256…) or a head PNG on Home, Templates, Skin Lab or in the Studio **Skin** tab —
  every template preview and the editor update instantly (no refresh). Invalid sizes get a precise error.
- **Normalisation** (`src/lib/mcskin.ts`): 64×32 skins are expanded to 64×64 (left limbs mirrored, Mojang's legacy hat rule applied),
  **Steve vs Alex arms are auto-detected** (override in the UI), alpha is preserved for hat / jacket / sleeves / pants layers.
- **Heads**: built from the skin automatically, or upload a custom head PNG (8×8 … 1024×1024) / a full skin to extract one.
- **Renderer** (`src/lib/mcrender.ts`): Canvas2D software 3D with exact per-face affine texture mapping, nearest-neighbour texels,
  key light + rim light, ground shadow, poses (idle / walk / wave). Views: Front, Side, Isometric, free 3D (drag to rotate),
  Full body or Head. Flat views snap to integer texel sizes for razor-sharp pixels; texture resolution scales with output size (4K-ready).
- **Character templates** (Boss Information Card, Boss Info Polaroids, Character Introduction, Character Stat Card, Character Showcase,
  Gaming Character Card Overlay, Player POV Tag, …) use the project skin; the built-in sample is original artwork shown only until you upload.
- The **Skin Lab** page (`/skins`) renders all views side by side and downloads transparent PNGs.

## Export
| Format | Codec flags |
|---|---|
| MP4 | H.264, yuv420p |
| WebM | VP8, `yuva420p` (alpha) |
| MOV | ProRes 4444, `yuva444p10le` (alpha) |

1080p / 1440p / 4K at 24/30/60 FPS. Transparency requires a scene with **Background → Transparent**.
"Quick draft (WebM)" records the live canvas in real time at preview resolution (no alpha).

## Template library
`catalog.ts` registers every template as `[name, category, archetype, accent, sprite, subtitle]`; an archetype
(`showcase`, `card`, `popup`, `title`, `glitch`, `logo`, `wipe`, `shatter`, `falling`, `social`, `milestone`,
`search`, `docu`, `thumb`, `portal`) builds the layers + keyframes. These are original designs inspired by the
common creator-template categories, not copies of any site's assets. Add a template by adding a row.

## Production notes / known limits
- **Server rendering needs a long-running Node host** (Docker/VM) with Chrome deps — not Vercel serverless. For
  scale use Remotion Lambda or a render worker queue; `route.ts` allows one render at a time per instance.
- **No auth, billing or cloud storage yet.** Projects live in `localStorage` (assets as data URLs, ~5 MB quota —
  the editor warns when full). Next steps: auth (Auth.js/Clerk), Postgres + S3/R2 for projects/assets,
  Stripe Checkout for `/pricing`, per-plan limits enforced in `/api/export`.
- Fonts load from Google Fonts at render time (needs network); self-host for offline/air-gapped renders.
- Minecraft is a trademark of Mojang AB; this project is unaffiliated. Item icons are original procedural pixel art.
