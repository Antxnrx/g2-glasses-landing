# Even G2 — 3D storytelling landing page

A scroll-driven three.js landing page for the Even G2 smart glasses. The glasses and the bust are modelled procedurally in code (no external assets).

**Story:** folded glasses → temples unfold → Mg/Ti hinge close-up → wearer's-eye view of the green HUD → glasses glide onto a 3D face → feature tour (Translate, Navigate, Teleprompt, Even AI) → call to action.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

Preview a single chapter without scrolling: `http://localhost:5173/?seek=3` (chapters 0–9).

## Files

- `src/glasses.js` — procedural G2 model (extruded wrap-curved front, lenses, Mg/Ti inlays, nose pads, hinged temples with battery pods). `setUnfold(0..1)` drives the hinges.
- `src/head.js` — sculpted bust built by deforming a sphere.
- `src/hud.js` — animated green HUD drawn to a canvas texture.
- `src/main.js` — scene, lighting, GSAP ScrollTrigger timeline, Lenis smooth scroll, GLB export.

The **Download 3D model (.glb)** button on the final screen exports the glasses for Blender etc.

Stack: three.js, GSAP ScrollTrigger, Lenis, Vite.
