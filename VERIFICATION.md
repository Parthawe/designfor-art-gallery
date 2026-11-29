# Release verification

## Automated checks

- TypeScript passes with strict checking.
- Manifest: 156 distinct stable IDs across four collections; 88 recovered source captions checked verbatim against the private inventory when present.
- All 312 optimized assets decode, retain the source aspect ratio, and do not exceed source dimensions.
- Five integration tests cover unique archive entries, empty-search recovery, direct artwork URLs with source attribution, reduced-motion entry and automatic archive fallback after actual WebGLRenderer creation fails in a DOM test environment.
- Production build emits 156 static artwork entry points.

## Browser checks against the local release

All 156 artwork links were opened through the interface. Each full image loaded at 1080 × 1350 with no failure. This verifies file loading and dimensions, not the anatomy or iconography depicted.

Passed: title/scene search (two Saraswati works), collection filtering (20 Volume 02 works), empty search and clearing, random discovery, full-frame viewing, refresh of a direct work link, browser Back restoring search, and focus restoration.

Spatial scene: five textured works rendered. Dragging visibly changed the viewpoint. Canvas selection opened Krishna. Keyboard panning/zoom, route selection, rearrangement and reset worked. No console errors occurred in the ordinary desktop flow.

A full-size image URL was intentionally blocked through browser network controls. The error panel appeared; unblocking and Try again loaded the image. The block and cache override were removed afterward.

Phone emulation at 390 × 844: archive opens first, two columns, document width 390 without horizontal overflow; the complete Saraswati image rendered at 358 × 447.5. Explicit spatial entry, The elements route, rearrange, reset and copy-link feedback passed. Reduced-motion emulation opened the archive with no canvas. Emulation overrides were cleared afterward.

WebGL-unavailable recovery is verified by the integration test, not by disabling the physical GPU in the browser. The browser does not expose the needed page-initialization test hook.

Screenshots are in qa/. No custom-domain settings were changed. No claim is made that these images have already been posted on Instagram.

## Apple Photos library / GitHub Pages revision

The user confirmed the Apple Photos–style library. The redesign uses system typography, a collection sidebar, a compact toolbar and a full-frame viewer. A separate review checked desktop, phone and viewer screenshots. Its contrast, metadata hierarchy and viewer-scroll findings were corrected before publication. Caption text and image assets are unchanged.

GitHub Pages project paths are tested by an additional integration test. The build uses the `/designfor-art-gallery/` base for assets and artwork routes. All original image dimensions and caption checks remain enforced.

## Artwork sharing revision · 29 November 2026

All 53 tests pass, including publication tests for static artwork metadata, HTML escaping, canonical URLs under a deployment subdirectory, distinct JPEG previews, image dimensions, and sitemap coverage. The GitHub Pages production build checks 160 works, 92 source captions, and 320 gallery image assets.

Each generated artwork page is checked for its own title, description, canonical URL, preview image, and GitHub Pages asset prefix. Every sharing JPEG preserves the complete composition and source aspect ratio without upscaling. The sitemap includes the library and all 160 artwork URLs. Sharing images are separate from the gallery's displayed assets and load only when requested. Receiving services may cache or crop previews; these checks do not assert how a particular messaging app will display them.
