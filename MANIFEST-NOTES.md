# Public artwork manifest

`artworks.json` contains 160 distinct works across the four original archival collections. Stable IDs, titles, dimensions and optimized asset basenames match the existing inventory and catalog. There are 92 source caption records and 68 filename-derived catalog labels. No posting status or creation-date field is included. Dates embedded in archive-relative paths remain provenance labels, not asserted production dates. Copyright years inside supplied caption/legal text are preserved.

## Fields

Each record contains `id`, `number`, `title`, `titleSource`, `collection`, `width`, `height`, `alt`, `image`, `thumbnail`, `description`, `sourceCaption`, `disclaimer`, `attribution`, `provenance`, `sha256` and `processNotes` (a string, with paragraph breaks). Caption-less descriptions are null rather than invented. Original title capitalization and spelling are retained.

`sourceCaption` matches the inventory string exactly, including archived handles and legal wording. All recovered captions contain normal newline characters; preserve their paragraph breaks when displaying them. `disclaimer` and `attribution` are extracted paragraph text for convenient display, with line separators normalized only.

Alt text for the 92 captioned works uses their recovered scene descriptions. For the 68 early works, descriptive alt text was written from the three existing First studies contact sheets. These observations identify broad visible composition, not fine anatomy or a fresh full-resolution review. Names are grounded in the existing catalog labels.

Item-specific source/art-direction paragraphs were recovered from the archived four-work batch notes where available. Batch backfill history and publication statements were omitted. Original-prompt references are reported only as retained archive material, not as recovered individual prompts. External source URLs inside recovered process notes were retained as provenance; they were not re-researched in this manifest pass.

## Validation

- 160 records; 160 unique stable IDs.
- 92 exact source-caption matches.
- 320 existing full-size/thumbnail asset references resolve locally.
- Every original dimension is 1080 × 1350.
- No machine-specific absolute paths, reference screenshots, profile experiments, video frames or supplemental paintings are included.
- Existing byte hashes are preserved; the original inventory performed exact byte and decoded-pixel deduplication. This pass does not add perceptual deduplication or religious-iconography approval.

## Reviewed additions

Four works from the November 28 batch extend the original 156-work inventory. Vithoba, Nataraja, Arjuna and Bhairava were reviewed at full size and as thumbnails before import. Source captions and legal wording were preserved exactly. Byte and decoded-pixel hashes were checked against the private inventory. The public derivatives preserve each approved PNG’s complete 4:5 composition; the prior production crop is described in the source caption sheet.
