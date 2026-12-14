# Remaining work

Updated November 29, 2026. This checklist records pending work; it does not authorize purchases, automatic publishing or domain changes.

The gallery includes 160 individual artworks with 92 source captions, plus 208 illustrated chapters with 1,033 ordered images and verbatim chapter captions. The archive, mobile discovery, image transitions, zoom, on-device saves and artwork link previews are implemented. Nightly poster production is already scheduled; it is not a missing setup task.

## Verify on real devices

- [x] Fix Saved-view restoration after refresh, including an empty Saved list. Add regression coverage.
- [x] Fix successful image retries remaining hidden; clear loading announcements after success or failure.
- [x] Share canonical artwork links without personal search, collection or saved-view parameters.
- [x] Keep keyboard focus on the selected artwork during paging, recover focus when a thumbnail leaves the strip or the final saved work is removed, and reuse neighboring thumbnail elements.
- [x] Recheck the current layout at 1440 × 900 and 390 × 844, saved-view refresh, viewer keyboard paging and return focus, collection filtering and empty-search recovery in the browser. See VERIFICATION.md for limits.
- [ ] Test iPhone Safari and Android Chrome. Check horizontal gallery and viewer swipes, pinch, double-tap, panning, cancelled gestures and returning to the same artwork. Record the devices and any reproducible failures. Automated gesture tests do not establish physical-device behavior.
- [ ] Check orientation changes and browser navigation. Confirm the selected artwork, theme, saved view, scroll and focus behave correctly after rotation, Back, refresh, and closing the viewer.
- [ ] Check accessibility with VoiceOver or TalkBack and a keyboard. Confirm artwork announcements, control labels, focus order, modal focus return, text scaling and reduced motion.
- [ ] Measure loading and animation on a slower phone and connection. Check first-image loading, rapid swipes, decoded-image handoffs and memory after a longer browsing session. Fix measured bottlenecks without cropping or recoloring artwork.
- [ ] Test real sharing destinations. Confirm the native share sheet, copied permanent links and artwork-specific previews in messaging apps. Preview metadata is implemented; receiving services may cache or crop it.

## Maintain the artwork archive

- [ ] Finish individual full-size review of the original archive: eight of 156 checked, 148 pending. See ARTWORK-REVIEW.md for decisions and limitations. Two inaccurate alt descriptions were corrected. The latest four additions already have individual production reviews.
- [ ] Recover original captions for the remaining 68 works where source records exist. The local archive search on November 29 found no additional source caption records for these works; connected Drive was checked on December 13. Newly written chapter captions are kept with their chapters and are not substituted for missing original captions. Preserve supplied text exactly; retain descriptive catalog labels where originals cannot be recovered.
- [ ] Import each future approved batch deliberately. Use the reviewed-batch importer, update release counts, check captions and derivatives, run validation, review the result and deploy within the approved scope. The importer is implemented; automatic website publication is not enabled.

## Optional later work

- [ ] Revisit desktop 3D curation as the collection grows. Add new work to thematic routes only when it fits; retain quick access to the complete archive.
- [ ] Configure a custom domain only if requested. Keep GitHub Pages as the current public address until ownership, DNS and the desired destination are confirmed.
- [ ] Resume the Hanuman video as a separate production task if requested. The previous version remains unapproved because scale and mountain contact drift. Preserve the free-only/no-Fal constraint unless the user changes it; do not include unfinished video frames in the gallery.

Visitor accounts, uploads, sales and AI-generation tools remain outside the gallery's current scope.

## Completed December 14

- Added English, Hindi, Marathi and Sanskrit interface choices, language preferences and explicit Google Translate page/caption links. Source captions remain exact.
- Added Mythic Space, a circular 3D exhibition with four curated worlds and complete-archive groups. Story portals open the existing chapter reader. World/group/portal selections survive URL restoration.
- Added reduced-motion and graphics-failure chapter lists, demand-driven rendering and scene resource cleanup.
- Browser checks cover desktop, a 390px phone layout, camera dragging, realm changes, opening chapters, translation links and native language controls. Physical-device and assistive-technology checks remain pending above.
