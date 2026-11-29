# Motion update

Focal interaction: spatial navigation and artwork repositioning. Camera and artwork positions use elapsed-time exponential damping so the response stays consistent at different refresh rates. Dragging uses a faster response than released motion; rearrange and reset settle without overshoot.

Continuity: retain unchanged thumbnail elements across navigation. Artwork opening uses a short image/surface transition; grid and spatial view changes use a bounded view transition when supported. Image changes wait for decode before fading to the new work, preserving the previous image while loading.

Feedback: short control feedback and a decelerating mobile drawer. No grid stagger, perpetual parallax or decorative loops.

Budget: five active textures; textures uploaded during loading; device pixel ratio capped at 1.5 for the canvas. Rendering stops when settled or the document is hidden. Reduced-motion visitors get immediate updates.

## Thumbnail / full-frame transition

Selecting a thumbnail carries the same image from its measured bounds into the full-frame viewer over 360 ms. Closing reverses the geometry into that artwork’s thumbnail over 280 ms and restores focus without changing the library scroll position. It uses a composited image overlay rather than fading the whole viewer. The decoded full-resolution image replaces the thumbnail preview underneath the transition.

Escape, Done, Back to Library and browser Back use the same return path. A close during opening starts from the current animated bounds. Resize or a reduced-motion preference change cancels the overlay cleanly. Links opened directly have no clicked-thumbnail origin and use immediate viewer entry.

Artwork paging uses a three-image horizontal track, clipped to the viewing area. Touch movement updates a compositor transform directly; release settles over 300 ms, or returns a cancelled/short drag over 220 ms. Arrow keys and Previous/Next use the same directional slide. Vertical movement remains native scrolling, a second finger cancels paging for pinch zoom, and reduced motion changes artwork immediately. Only the current and two adjacent full-size images are retained for preloading. Captions, permanent URLs and the thumbnail return target update with the committed artwork.

Rapid keyboard input retains only the latest pending direction, so repeated keys remain responsive without building an animation backlog. Closing mid-slide captures the current artwork's transformed bounds before removing the paging track and uses those bounds for the return to its thumbnail. Neighbor thumbnails are preloaded alongside three low-priority full-size images, with both caches bounded to the current neighborhood.

The artwork surface now owns pinch zoom (1–4×) and double-tap zoom (2.5× at the tapped detail). Magnified one-finger gestures pan within image bounds; fitted horizontal gestures remain with the pager. Vertical drags on a fitted artwork scroll its viewer toward the captions. Gestures beginning outside the artwork retain native browser behavior. A keyboard-accessible Zoom in / Fit image button provides the same control. Animated zoom settles over 280 ms and can be grabbed at its displayed frame. Reduced motion skips zoom animation. Image replacement preserves zoom; artwork changes and viewport resizing restore fit. Closing uses the magnified image bounds for the return transition.

Mobile discovery now reuses the same image nodes across card promotion, avoiding a decode/repaint handoff at the end of a swipe. Drag transform updates are coalesced with requestAnimationFrame. The stack uses a 760px perspective, 260px incoming depth and up to 20 degrees of outgoing rotation. Release settles in 220–380ms based on travel and velocity; cancelled drags restore all affected cards to their resting planes. A single pending navigation direction handles repeated arrow/button input without an animation backlog. Reduced motion still changes artwork directly.

## Focused gallery revision · 29 November 2026

The focused gallery now uses the same horizontal artwork sequence on desktop and phone. CSS perspective places the current image in front and neighboring planes behind. Selection reuses loaded neighboring images and settles over 360ms; metadata and strip selection update together. Stage clipping keeps depth inside the image region. There is no autoplay or animation while idle.

Vertical scrolling remains native on phones. Horizontal swipes, arrow controls, keyboard navigation, and the thumbnail strip all select the same work. Resizing or changing reduced-motion preference cancels active plane animations without resetting the chosen image. On return from full-image viewing, the destination is set before the shared-image flight so a newly paged work does not need a second promotion animation. Reduced motion hides neighboring planes and skips animated transitions.
