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

## Focused viewing revision · 29 November 2026

The entrance now presents a complete artwork, source description, and bounded previous/next controls. The searchable index is a separately named mode. Collection navigation is closed and inert by default. CSS perspective replaces the WebGL entrance, so browsing remains available when a graphics context cannot be created.

All 66 tests pass, including the focused gallery's bounded navigation, seven-work strip, thematic sequences, keyboard selection, horizontal swipe versus vertical scroll, saved-work persistence, unavailable storage, empty recovery, failed-image retry, and late image events after disposal. Acceptance tests cover reduced-motion entry, focused browsing URLs, malformed artwork URLs, delayed index creation, GitHub Pages paths, and collection-drawer keyboard recovery. The production build preserves 160 works, 92 source captions, 320 source-derived gallery assets, and all sharing metadata.

Rendered checks at 1440 × 900 and 390 × 844 confirm that neighboring planes stay within the stage, descriptions remain separate, images retain 4:5 proportions, and the phone document has no horizontal overflow. Phone controls sit below the image. The themed viewer advances within the chosen sequence and returns to the work last viewed. Search for Nataraja returns the matching work. Saved-work add/remove and empty-state recovery were checked through the UI. Test saves were removed afterward. Screenshots are retained in the workspace's outputs/designfor-art-focused directory.

The layout detector returned no findings. Captured views are rendering evidence, not user research or a review of religious iconography.

## Saved state, retry and sharing corrections · 29 November 2026

All 72 tests pass. Six added regression tests cover saved-view URL restoration, changing themes out of Saved, empty Saved URLs, canonical copy links, successful image retry recovery, and saved-only selection. TypeScript, the 160-work manifest check and the production build pass.

Saved mode now survives refresh through `saved=1` in browsing URLs. An empty Saved list retains that state too. Successful image retries remove the failure styling and stop announcing a busy image. Active-image request priority is set before the request starts. Shared artwork links omit personal browsing filters; internal navigation still retains them.

Browser checks against the built release at 1440 × 900 and 390 × 844 passed: Saved refresh restored the saved sequence and selected work; changing to All works cleared Saved mode; arrow-key viewer paging advanced from Krishna to Vithoba; closing returned focus to Vithoba's gallery thumbnail. Volume 02 filtering produced 20 works, and an unmatched search offered Clear filters. The desktop and phone screenshots show complete portrait images with controls outside the artwork. No console errors were captured during this flow. The temporary Krishna save was removed afterward without clearing existing saved works.

These browser checks do not verify physical touch, iPhone Safari, Android Chrome, screen-reader speech, slow-device performance or messaging-app previews. The original 156 artworks still need individual full-size content reviews. No additional original caption records were found in the local archive; 68 remain unrecovered. No creation dates or captions were invented.

## Keyboard continuity and first individual reviews · 29 November 2026

All 77 tests pass. Added coverage checks focus after keyboard paging, focus when an old thumbnail leaves the strip, recovery after removing the final saved work, retry loading announcements, thumbnail reuse and bounded image elements across 100 selections.

The browser reproduced focus dropping to the body after an arrow-key change on the artwork button. After the correction, both the development and built versions keep focus on the newly selected artwork button. Thirty rapid keyboard advances retained three large artwork elements and seven strip thumbnails. This establishes bounded mounted elements, not a long-term memory or frame-rate result. Thumbnail images are reused across adjacent selections; reduced-motion updates skip animation-related computed-style reads.

A throttled loading measurement was attempted with 150 ms latency, 200,000 bytes/second download and fourfold CPU throttling. The session expired before timing results returned, so no loading-speed claim follows from that attempt. Network/cache/CPU overrides were restored afterward. Physical-device performance, native touch and screen-reader speech remain unverified.

Eight original works were opened individually at 1080 × 1350. Decisions and visible limits are recorded in ARTWORK-REVIEW.md; 148 original works remain pending. Agastya's seated pose and Agni's wet stone setting now have corrected alt descriptions. Source captions, legal wording and image bytes are unchanged.
