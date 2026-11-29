# Design direction

The user rejected the editorial serif exhibition and requested Apple's design system. This release follows Apple HIG layout and typography guidance, with Apple Photos as the confirmed interface reference.

Mode: Experience. The artwork leads; the interface behaves like a familiar media library.

System typography using -apple-system and platform fallbacks. Restrained hierarchy, readable 13–17px controls and metadata, 28px section titles. Neutral grouped surfaces, subtle separators, blue selection and clear focus. No display-serif slogans, letter-spaced captions, arrow decoration, or numbered catalog labels in the main grid.

Desktop: persistent collection sidebar, compact toolbar, artwork grid and a full-window viewer. Phone: compact header, collection picker, two-column grid and full-frame viewer. Spatial exploration is a secondary view, retaining the same artwork and navigation.

Apple HIG references: https://developer.apple.com/design/human-interface-guidelines/layout and https://developer.apple.com/design/human-interface-guidelines/typography . This is an HIG-informed web interface, not native SwiftUI and not an Apple product.

Mobile discovery: the Spatial view uses a vertically navigated CSS 3D artwork deck on screens up to 700px. The current image remains complete and large; adjacent works sit behind it and move forward on a vertical swipe. Theme tabs, on-device saves, native sharing/copy-link and a route back to All works follow familiar social discovery patterns. There are no invented popularity counts or personalized ranking claims. Desktop keeps the Three.js exhibition. Reduced motion uses direct card changes.

Immersive mobile viewing uses a charcoal media surface with full-width contained artwork. The library and desktop exhibition retain their existing light surfaces. Compact navigation sits outside the image so controls never cover its composition. Incoming cards begin 260px behind the active plane; outgoing cards recede while rotating away. Drag writes are coalesced per animation frame, and settling duration responds to the distance and release velocity. Loaded neighboring images are reused when promoted to the active work.
