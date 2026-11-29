# Design.for.art — Artwork Library

A public gallery of 160 mythological artworks across four collections. A focused media view leads with one complete image, its description, and neighboring works in depth. A separate artwork index supports search and collection browsing. Built with Vite and TypeScript.

Live: https://parthawe.github.io/designfor-art-gallery/

## Develop and build

Use Node 20.19, 22.12+ or 24+.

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
- `public/art/`: 320 optimized full-view and thumbnail WebP assets. Viewing images are 1080 × 1350; thumbnails are 360 × 450. Compositions are complete, with no crop, creative recoloring or upscale.
- `src/main.ts`: semantic archive, URL/history state and full-frame artwork viewer.
- `src/focus-gallery.ts`: responsive focused gallery, bounded horizontal navigation, three image planes, a seven-work thumbnail strip, source descriptions, on-device saves, sharing, and image retry. CSS perspective supplies depth without WebGL.
- `src/routes.ts`: the four curatorial routes. These are separate from the four source collections.
- `scripts/`: manifest checks, asset preparation and static route generation.

## Explore

Gallery opens first with Krishna Under Govardhan and all 160 works available through previous/next controls, horizontal swipes, keyboard navigation, and a nearby-artwork strip. The selected work stays complete and unaltered. Neighboring images recede into depth and are clipped to their stage so they cannot obscure the description. The four thematic routes select their original curated sequences.

All artwork opens a searchable index with source-collection filters. Collections and thematic navigation also remain available from the header menu. The collection drawer is closed and inert until opened. The gallery mounts only the active full image and up to two neighbors; the full index is created when requested.

Reduced-motion visitors begin in All artwork. They can explicitly choose Gallery, where adjacent planes are hidden and selection changes directly. Resizing or changing the motion preference cancels transitions without resetting the selected work. Failed images offer retry, failed storage reports that saving is unavailable, and an empty saved collection has a route back to all works.

Keyboard: Tab reaches all controls. In Gallery, Left/Right navigate; on the artwork stage, Home/End select the endpoints and Enter opens the current work. Escape closes a viewer or collection drawer. The full viewer retains paging, zoom, source captions, attribution, and permanent `/work/<id>/` links. Closing it returns to the work last viewed within the current gallery or thematic sequence. Gallery URLs retain the focused artwork through `focus=<id>`.

## Add future artwork

1. Keep original production PNGs outside the public repository, in the private archive.
2. Confirm the image is project-generated and suitable to publish. Do not import reference screenshots, profile experiments, video-development frames or unverified supplemental paintings.
3. Add a record to `artworks.json` with a unique, stable lowercase hyphenated ID. Do not change existing IDs. Preserve source titles and supplied legal text exactly. Use `sourceCaption: null` when no caption is recovered, and identify filename-derived titles as catalog labels. Do not infer creation or Instagram-posting dates.
4. Add uncropped WebP derivatives to `public/art/`: one viewing image no larger than the original and one thumbnail. `ART_ARCHIVE=/absolute/private/archive npm run prepare:art` can rebuild them from the manifest's archive-relative provenance paths. No filters are applied.
5. A four-work batch with a verified local review record can be imported using `node scripts/import-approved-batch.mjs /absolute/private/batch-folder`. The importer checks review status, original hashes, captions and duplicate images, and prepares only optimized public assets. Update the release-count assertions in `scripts/check-manifest.mjs` after intentionally adding works and captions. Update `src/routes.ts` only if the work belongs in a curated passage.
6. Run `npm run build`, inspect desktop/mobile and full-frame views, then merge to main. GitHub Actions runs the tests and build, uploads dist, and deploys GitHub Pages.

## Attribution and content limits

92 works have source captions, kept verbatim including historic handles and legal wording. 68 earlier works use descriptive catalog titles. The inventory does not establish which images have been posted to Instagram. Source folder labels are provenance, not verified creation dates.

156 originals were checked for exact byte/pixel duplicates. Visual inventory review was at contact-sheet scale, not individual full-resolution anatomy or iconography approval. Four supplemental paintings remain excluded pending verification. Original production files and private inventories are not published. See `MANIFEST-NOTES.md` and `INVENTORY-NOTES.md`.

© 2026 @design.for.art. All rights in copyrightable contributions are reserved, subject to applicable law. Please ask before reposting, modifying, or using this artwork commercially.

Publishing the source does not grant an open license to the artworks. Visitor accounts, uploads, sales and generation tools are outside this release.

## GitHub Pages deployment

Pages uses GitHub Actions as its publishing source. The workflow builds with `GITHUB_PAGES=true`, which sets the base URL to `/designfor-art-gallery/`. Asset URLs, library navigation and permanent artwork paths use that base. Static artwork entry points preserve refresh behavior. The repository is public.

To preview the hosted path locally:

```sh
GITHUB_PAGES=true npm run build
GITHUB_PAGES=true npm run preview
```

Open the project URL printed by Vite. The default local dev build still works at `/`.

## Artwork link previews

The production build writes Open Graph and Twitter card metadata into each artwork's static HTML. Links identify the selected artwork before JavaScript runs, with its source title, description or alt text, canonical URL, and an uncropped JPEG preview. The library uses Krishna Under Govardhan as its cover. Preview JPEGs are generated into `dist/share/` at build time; original production images stay private.

`dist/sitemap.xml` lists the library and every artwork URL without browsing filters or invented modification dates. The default publication address is `https://parthawe.github.io/designfor-art-gallery/`. For another deployment, set `SITE_URL` to its complete HTTPS base URL, including any subdirectory, when building. Also configure Vite's base for that deployment. The generated `robots.txt` references the sitemap; on GitHub project Pages, crawler directives are controlled at the domain root rather than this subdirectory.

Sharing previews can be cached or cropped by the receiving service. The gallery's own artwork views continue to show the complete composition.

## Responsive viewing and saved works

The same gallery and artwork sequence work on desktop and phone. On desktop the description sits beside the image; on phones it follows the image, with navigation controls outside the composition and a horizontally scrolling theme selector. Vertical page scrolling stays available while horizontal swipes change artwork.

Saved works are stored only in this browser's localStorage (`designfor-art:saved`). They are not synced, uploaded or associated with an account. Clearing site data removes them. Share uses the device's share sheet where available and otherwise copies the permanent artwork URL. No popularity counts, rankings, or personalization are implied.

The four approved works from the November 28 batch have been added to Daily studies. Their source captions remain verbatim, and full-resolution/thumbnail review notes are retained in their process notes. Original production PNGs and private staging records remain outside this repository.
