# Design.for.art — spatial atlas

A public exhibition of 156 mythological image studies across four archival collections. Built with Vite, TypeScript and Three.js.

Live: https://design-for-art-gallery.pawar-d-parth.chatgpt.site/

## Develop and build

Requires Node 20.19+ or 22.12+.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

`npm run check` checks TypeScript, unique manifest IDs, source-caption coverage, dimensions and asset aspect ratios. When the private inventory is locally available, it also verifies captions verbatim and original hashes. The production build emits static HTML entry points for every `/work/<id>/` URL, so refresh does not rely on an unknown SPA fallback.

## Source structure

- `artworks.json`: the single artwork manifest, including stable IDs, original titles, original collections, dimensions, descriptive alt text, asset URLs, available source captions, process notes and archive-relative provenance.
- `public/art/`: 312 optimized full-view and thumbnail WebP assets. Viewing images are 1080 × 1350; thumbnails are 360 × 450. Compositions are complete, with no crop, creative recoloring or upscale.
- `src/main.ts`: semantic archive, URL/history state and full-frame artwork viewer.
- `src/spatial.ts`: lazy-loaded WebGL renderer, bounded pan/zoom, raycast selection, reset and rearrangement. At most five artwork textures are active. Textures and renderer are disposed on route/view changes.
- `src/routes.ts`: the four curatorial routes. These are separate from the four source collections.
- `scripts/`: manifest checks, asset preparation and static route generation.

The earlier CSS 3D prototype remains in Git history. Its public repository is separate. This release uses the requested `Parthawe/designfor-art-gallery` repository and the existing Sites project. No custom-domain configuration is changed.

## Explore

Desktop opens the spatial atlas. Drag to pan, scroll or use the zoom buttons to move closer, and select an image. Shift-drag a work to reposition it. Rearrange creates a different bounded arrangement; Reset view restores the initial layout and camera. These layout changes are visitor-local; no server edits or uploads occur.

Phones and reduced-motion visitors open All works first. Spatial view remains an explicit option. If WebGL creation fails or its context is lost, the archive opens automatically with an explanation. Search, source-collection filters, empty results and image failures have recovery controls.

Keyboard: Tab reaches all controls and artwork links. On the spatial stage, arrows pan, +/− zoom and Home resets. Native dialogs contain focus; Escape closes the artwork; left/right selects previous/next work. Every artwork has a permanent `/work/<id>` URL. Its query preserves the browsing view, search, collection and thematic route. Browser Back restores those values and browsing scroll.

## Add future artwork

1. Keep original production PNGs outside the public repository, in the private archive.
2. Confirm the image is project-generated and suitable to publish. Do not import reference screenshots, profile experiments, video-development frames or unverified supplemental paintings.
3. Add a record to `artworks.json` with a unique, stable lowercase hyphenated ID. Do not change existing IDs. Preserve source titles and supplied legal text exactly. Use `sourceCaption: null` when no caption is recovered, and identify filename-derived titles as catalog labels. Do not infer creation or Instagram-posting dates.
4. Add uncropped WebP derivatives to `public/art/`: one viewing image no larger than the original and one thumbnail. `ART_ARCHIVE=/absolute/private/archive npm run prepare:art` can rebuild them from the manifest's archive-relative provenance paths. No filters are applied.
5. Update the release-count assertions in `scripts/check-manifest.mjs` after intentionally adding works and captions. Update `src/routes.ts` only if the work belongs in a curated passage.
6. Run `npm run build`, inspect desktop/mobile and full-frame views, then publish the same pushed commit through Sites.

## Attribution and content limits

88 works have recovered captions, kept verbatim including historic handles and legal wording. 68 earlier works use descriptive catalog titles. The inventory does not establish which images have been posted to Instagram. Source folder labels are provenance, not verified creation dates.

156 originals were checked for exact byte/pixel duplicates. Visual inventory review was at contact-sheet scale, not individual full-resolution anatomy or iconography approval. Four supplemental paintings remain excluded pending verification. Original production files and private inventories are not published. See `MANIFEST-NOTES.md` and `INVENTORY-NOTES.md`.

© 2026 @design.for.art. All rights in copyrightable contributions are reserved, subject to applicable law. Please ask before reposting, modifying, or using this artwork commercially.

Publishing the source does not grant an open license to the artworks. Visitor accounts, uploads, sales and generation tools are outside this release.
