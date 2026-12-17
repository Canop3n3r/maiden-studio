# Maiden Studio v1 — Architecture & Design

Maiden Studio is a stylized 3D character dress-up and tactile physics toy.  
**v1 constraint:** zero AI, zero chat/dialogue — craft goes into anatomy, animation, wardrobe, and touch.

Live: `https://canop3n3r.github.io/maiden-studio/`

## Goals

- Three distinct animated characters (Clara, Sera, Lyra) on one modular skeletal rig
- Direct raycast poke / pull / spin / move interaction with personality-specific reactions
- Swappable modern + fantasy wardrobe with colors, finishes, surprise looks, and persistence
- Mobile-first studio UI with hideable HUD and PWA shell
- Pure simulation modules unit-tested independently of Three.js

## Layer Map

```
┌─────────────────────────────────────────────┐
│  UI (HUD)     — cast / look / pose / studio │
├─────────────────────────────────────────────┤
│  Interaction  — modes, raycast, orbit/move  │
├─────────────────────────────────────────────┤
│  Studio       — lights, pedestal, backdrops │
├─────────────────────────────────────────────┤
│  Characters   — rig, face, body, wardrobe    │
│                 meshes, secondary motion    │
├─────────────────────────────────────────────┤
│  Core (pure)  — springs, IK/pull, expressions│
│                 mood, poses, catalog, save  │
└─────────────────────────────────────────────┘
```

Each layer can deepen in future updates without rewriting the others.

### `core/` — pure simulation & state

| Module | Responsibility |
|--------|----------------|
| `springs.js` | 1D/3D spring-damper integrator, chains, impulses |
| `ik.js` | Grab/pull solver with reach clamp + personality resistance |
| `expressions.js` | Expression blend state machine + poke→face mapping |
| `mood.js` | Affinity meter (0–100) with event deltas & drift |
| `poses.js` | Named joint pose targets + smoothstep blend |
| `wardrobe-catalog.js` | Item catalog, validation, surprise outfits |
| `personalities.js` | Clara / Sera / Lyra visual & behavioral profiles |
| `persistence.js` | `localStorage` schema serialize/deserialize |

These modules never import Three.js. Vitest covers them under `tests/`.

### `characters/` — VRM presentation (Sprint 2)

| Module | Responsibility |
|--------|----------------|
| `vrm-loader.js` | `GLTFLoader` + `VRMLoaderPlugin`; bundles under `public/models/` |
| `lookdev.js` | Material tint profiles for Clara / Sera / Lyra + interactable tagging |
| `character.js` | VRM wrapper: expressions, lookAt, spring bones, poke/pull, poses |
| *(legacy)* `rig/face/body/hair/wardrobe-meshes` | Procedural mannequin path retired from runtime |

**Models (Sprint 3):** Clara → `AvatarSample_A`, Sera → `AvatarSample_B` (permissive sample terms); Lyra → CC0 `HairSample_Female_CC0.vrm` (long-hair female). See `public/models/LICENSE.md`.

**Interact zones** derived from mesh names + hit height: `hair`, `face`, `hand`, `arm`, `shoulder`, `waist`, `skirt`, `leg`, `torso`.

**Camera presets:** Full / Upper / Face with aspect-aware damped transitions.

**Studio environments:** Warm Sunset Loft, Starlight Terrace, Soft Pastel Dressing Room, Portrait Studio (+ floating motes).

### `physics` (distributed)

Spring secondary motion lives as `character.secondary[]` updaters attached when wardrobe pieces with `physics: chain|sway` are equipped. Pull IK state lives in `core/ik.js` and is sampled each frame into spine/neck lean.

### `interaction/`

Three exclusive modes (so touch never fights the camera on phones):

1. **Touch (interact)** — raycast poke; drag on pull zones for spring IK
2. **Orbit** — camera theta/phi + wheel/pinch radius
3. **Move** — drag to slide on the floor; dominant horizontal gesture or double-tap to spin (fast spin → dizzy)

### `studio/`

Three-point lighting (key / fill / rim) + hemisphere, soft contact shadow blob, turntable pedestal, switchable backdrops: Warm Loft, Moonlit Courtyard, Minimal Cyclorama.

### `ui/`

Responsive HUD: side panel on desktop, bottom drawer on mobile; tabs for Cast / Look / Pose / Studio; Hide HUD for clean framing. No dialogue boxes.

## Personalities (v1)

| ID | Tone | Idle | Poke bias | Pull |
|----|------|------|-----------|------|
| Clara | Warm & playful | Bouncy | Happy / amused | Low resistance, high follow |
| Sera | Cool & composed | Still | Skeptical | High resistance |
| Lyra | Shy & dreamy | Soft sway | Flustered + blush | Medium |

### Look-dev lock (approved sheets)

Starter outfits, skin/eye/hair colors, and face extras are locked to Aaron’s approved sheets:

- **Clara** — warm tan-olive, hazel-amber eyes, freckles, chestnut high ponytail + terracotta bow, cream crop sweater, navy pleated mini, brown ankle boots, gold pendant
- **Sera** — cool porcelain, emerald eyes + winged liner, jet asymmetrical bob, charcoal moto jacket + silver clasps, burgundy tunic, black leggings, tall dark boots, silver drops
- **Lyra** — rosy fair + heavy blush, violet-blue eyes, silver-blonde waves + circlet, sage/cream midi dress + gold sash, lavender capelet, cream laced flats

Runtime meshes are procedural (lathe/capsule/sphere) on the modular rig so wardrobe and physics stay swappable; future passes can swap in sculpted GLTF shells without rewriting interaction or catalog layers.

## Wardrobe categories

Hair · Tops/Dresses · Bottoms · Outerwear · Footwear · Accessories  

Each item supports color swatches and (non-hair) material finishes. **Surprise** randomizes a coordinated look. **Save Look** + auto-save write per-character outfit & mood via `maiden-studio-v1` in `localStorage`.

## Poses

Relaxed · Confident · Shy · Twirl · Wave · Showcase — slerp/smoothstep blend between joint offset maps.

## Persistence schema

```json
{
  "version": 1,
  "activeCharacter": "clara",
  "backdrop": "warm-loft",
  "characters": {
    "clara": { "mood": 50, "outfit": { "...": "..." } },
    "sera": { "mood": 50, "outfit": { "...": "..." } },
    "lyra": { "mood": 50, "outfit": { "...": "..." } }
  }
}
```

Unknown ids / finishes are repaired by `validateOutfit` / `deserializeSave`.

## Build & deploy

- Vite app with `base: '/maiden-studio/'`
- `npm test` — Vitest on pure modules
- `npm run build` — static `dist/`
- `.github/workflows/pages.yml` — configure-pages → upload-pages-artifact → deploy-pages on push to `main`

## Future depth (non-goals for v1)

- Skinned GLTF authoring pipeline
- Cloth self-collision / GPU strands
- Voice or dialogue layers (explicitly out of scope until requested)
- Multiplayer / sharing codes
