# Design.for.art

An illustrated library of mythology. Read a chapter scene by scene, see how an image becomes a print, or browse individual works from the collection.

[Open the story library](https://parthawe.github.io/designfor-art-gallery/) · [Browse all artwork](https://parthawe.github.io/designfor-art-gallery/?view=archive)

[![The Temple Within chapter reader showing Pusalar laying the first stone, with adjacent scenes and a filmstrip below](docs/assets/the-temple-within-reader.jpg)](https://parthawe.github.io/designfor-art-gallery/story/the-temple-within-pusalar/?scene=2)

*“The first stone,” the second scene in The Temple Within. The reader keeps the images in their original order and labels the print study separately.*

## Read The Temple Within

1. Open [The Temple Within](https://parthawe.github.io/designfor-art-gallery/story/the-temple-within-pusalar/?scene=1), the story of Pusalar building a shrine in his mind. Move through the chapter with the arrows or choose a scene from the filmstrip.
2. Open **The first stone** in the full-image viewer to look closer. Close it to return to the same scene, or use **Copy scene link** to share that moment in the chapter.
3. Choose **Print** at the end of the filmstrip to see the print study. Open **Original caption & source notes** for the source text and artwork context.

For a different way through the collection, try **Space** to explore chapters by theme or **All artwork** to search and filter individual works.

## Develop

Use Node 20.19, 22.12+ or 24+.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

`npm run check` validates TypeScript, both manifests, stable IDs, source captions, image dimensions and uncropped derivatives. Private source receipts, when available, also verify chapter captions and image order against the imported files. Tests cover discovery, keyboard navigation, saved state, sharing, history, paging, zoom and publication metadata.

## Browse

**Stories** has a latest chapter, title and scene search, alphabetical sorting, unread chapters and chapters in progress. Search accepts names with or without diacritics. Chapter progress is stored on this device. Inside a chapter, use the arrows, filmstrip, horizontal swipe or Left/Right keys on the image stage. Scenes remain in source order; the final print presentation is labeled separately. Open any scene for full-image paging and zoom. Closing the viewer returns to the scene last viewed.

**Gallery** retains the original 160-work collection, with neighboring images in CSS perspective, four curated thematic routes, on-device saves and permanent artwork links. It uses no WebGL canvas. **All artwork** provides the original collection index, search and intersecting collection/theme filters.

Reduced motion hides neighboring image planes and disables transitions. Images stay complete, without cropping or recoloring. Unavailable images offer retry. Storage failure does not prevent browsing. There are no visitor accounts, uploads, sales, analytics or generation tools in this application.

## Source structure

- `artworks.json` and `public/art/`: the original individual-artwork inventory and optimized assets.
- `stories.json`: stable chapter and scene IDs, exact source captions, ordered frames, source image hashes, archive timestamps and provenance labels.
- `public/stories/`: optimized chapter viewing images and thumbnails. The 157 images also found in the individual-artwork archive reuse its existing assets.
- `src/stories.ts` and `src/stories.css`: chapter library, reader, progress and responsive layouts.
- `src/main.ts`: view selection, URL/history state and the full-image viewer.
- `src/focus-gallery.ts`: the original focused artwork gallery.
- `scripts/check-stories.mjs`: chapter and asset validation.
- `scripts/import-stories.mjs`: repeatable local chapter import.
- `scripts/build-routes.mjs`: static artwork/chapter pages, sharing previews, public manifests and sitemap.

The chapter archive contains 1,033 source images; 157 also appear among the 160 individual artworks. There are 1,036 distinct original image hashes across both manifests. Counts describe the imported archive, not Instagram publishing status.

## Add a chapter

Export publication-ready chapter folders into a private directory. Each folder needs numbered PNGs, `Instagram captions.txt` and `Slide order.txt`. The order file can contain filenames alone or filenames followed by an em dash and a scene description. Keep folder names stable; they determine chapter IDs. Put any print presentation after the narrative scenes.

```sh
node scripts/import-stories.mjs /absolute/private/chapter-export
npm test
npm run build
```

The importer checks consecutive ordering, decodes the source files, preserves captions, records original hashes and prepares uncropped WebP derivatives. Existing image hashes reuse their public assets. Source PNGs remain private. New imports receive an archive timestamp; it is not presented as an artwork's creation or posting date. The importer does not generate, schedule or post content.

For individual artworks, the existing verified four-work importer remains available:

```sh
node scripts/import-approved-batch.mjs /absolute/private/batch-folder
```

Its release-count assertions in `scripts/check-manifest.mjs` must be updated intentionally when the individual-artwork inventory grows. Chapter checks derive their counts from the manifest.

## Publication

GitHub Pages deploys from the existing Actions workflow on `main`. It runs tests, builds with `GITHUB_PAGES=true`, and publishes `dist`. No domain or social account settings are changed.

To inspect the project subdirectory locally:

```sh
GITHUB_PAGES=true npm run build
GITHUB_PAGES=true npm run preview
```

Each `/work/<id>/` and `/story/<id>/` route has a static HTML entry point, canonical URL, source description and uncropped JPEG sharing preview. Chapter scene links use `?scene=2`; the chapter cover supplies the sharing preview. Filters and personal reading state are omitted from copied scene links. The sitemap contains canonical routes without invented modification dates. For another deployment, configure Vite's base and set `SITE_URL` to the complete HTTPS base URL.

## Attribution and review limits

All 208 chapter captions and 92 individual-artwork captions are preserved as supplied. The other 68 individual artworks retain descriptive catalog labels. Source folder timestamps establish archive ordering, not creation or publication dates.

All imported chapter assets were decoded and checked for dimensions, source order and matching captions. Forty images from seven chapters were also inspected together at contact-sheet scale during this update; the site was checked in desktop and phone browser layouts. This does not establish full-resolution anatomy or religious accuracy for the entire archive. Reference screenshots, profile experiments and unfinished videos are excluded. Production PNGs, private source receipts and connector download links are not published.

Saved works (`designfor-art:saved`) and reading progress (`designfor-art:reading`) remain in the browser's localStorage on this device. They are not synced or uploaded. Clearing this site's data removes them.

© 2026 @design.for.art. All rights in copyrightable contributions are reserved, subject to applicable law. Please ask before reposting, modifying, or using this artwork commercially. Publishing the website source does not grant an open license to the artwork.

## Languages and translation

The language menu offers English, Hindi (हिन्दी), Marathi (मराठी) and Sanskrit (संस्कृतम्). Navigation, filters, reader controls and status messages are translated directly in the application. The brand also has a Devanagari label. A language choice is saved on this device and carried in browsing and shared scene URLs through `lang=hi`, `lang=mr` or `lang=sa`. Explicit language links override the saved preference.

Original artwork titles, descriptions and source captions remain unchanged. Each chapter and full-image viewer offers a Google Translate text link containing the exact source caption. The language menu also offers Google's website translator, which can translate the complete page and offers more target languages. Both open in a new tab. No Google script, embedded widget, API key or paid translation service is loaded by the gallery. Website translation availability depends on Google's service and region; the direct caption link is also available.

Google Translate was checked with a Sanskrit chapter caption and a complete translated chapter page. Native Devanagari controls were checked in desktop and 390px phone layouts. Translation is not a verification of the underlying religious interpretation. Official reference: [Google Translate website translation help](https://support.google.com/translate/answer/2534559).

Language preference uses `designfor-art:language` in localStorage. It is separate from saved artworks and reading progress. Clearing this site's browser data removes it. Translation links omit search queries and personal saved/reading filters. Google receives the public page or caption only when its link is opened.

## Mythic Space

The Space tab opens a circular 3D exhibition of story artwork. Four curated worlds connect chapters through shelter and devotion, rivers and crossings, light and sky, and forests. These are artistic groupings, not a diagram of religious cosmology. All chapters are also available in groups of eight.

Drag horizontally or use the arrow controls to turn. The stage supports Left/Right, Home and Enter. Artwork opens its original chapter, with full-image reading, captions and translation controls. URLs preserve the world, group, selected portal and language.

Three.js loads only on entering Space. Rendering runs on input, image loading and resize rather than an idle animation loop. The scene contains eight source images at a time; textures and scene resources are disposed when leaving or changing worlds. Artwork surfaces use their original colors and proportions. A still chapter list remains available for reduced motion and when 3D rendering is unavailable. No models, music, tracking or paid media services are added.
