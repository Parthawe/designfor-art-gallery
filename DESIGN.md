# Design direction

Mode: Experience. The artwork leads; the interface uses familiar Apple media-viewing conventions and system typography.

## Viewing hierarchy

The default Gallery presents one complete 4:5 work at a time. A charcoal media surface supports the archive's dark, hazy paintings without a white interface competing with them. The active image remains upright, at full opacity, uncropped, and unaltered. Two neighboring works recede in CSS perspective to explain horizontal navigation. Their stage clips all overflow so they never enter the description column.

At wide sizes, the title and source description occupy a separate 280px column. The media stage grows with viewport height. At 900px and below the description follows the image; phone navigation sits beneath the artwork. There is no idle animation or autoplay. A strip of up to seven nearby works provides direct selection and location within the collection.

## Navigation

The header names the two modes, Gallery and All artwork. The latter retains the light, searchable library with collection filters. Collection navigation is a closed drawer on every screen, with keyboard containment and Escape recovery. Four existing themes and on-device saved works are directly available in Gallery. Shared viewing URLs retain the selected image, and closing the full viewer returns to the last work viewed.

## Foundations

System font stack: -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif. Gallery surface #151516, primary text #f5f5f7, secondary text #a7a7ae, descriptions #c0c0c6, and interaction blue #a5caff. The index uses #fafafa and dark text. Full-image viewing uses #111113. Controls have visible focus, restrained rounding, and a 44px interaction target where the layout permits. Titles range from 25px on phone to 34px on wide screens.

## Motion and resilience

Selection moves existing image planes through depth over 360ms. Captions and selected-thumbnail state change together. The gallery uses CSS perspective rather than a WebGL canvas. Only the selected image and up to two neighbors are mounted. Reduced motion hides neighboring planes and skips transitions; initial entry uses the index. Resize and motion-preference changes settle animations without losing position. Image failures, unavailable storage, and an empty saved collection have explicit recovery.

The full viewer preserves the existing image transition, horizontal paging, bounded zoom, source captions, and supplied legal text. Source imagery and attribution remain product facts, not styling material.

## Archive refinement, November 30

The library uses three generous columns on desktop and two on phones, with complete uncropped compositions. The header keeps the brand, explicit view names and search. The page title appears once. Four thematic routes are also usable as in-place archive filters; they intersect with collection and title/scene search and persist in `exhibition` URLs. The collection name is omitted beneath each work when it is already selected. Random discovery uses the currently filtered set. Empty results retain all filter controls and provide a complete reset.
