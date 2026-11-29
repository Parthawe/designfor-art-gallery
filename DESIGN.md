# Design direction

The user rejected the editorial serif exhibition and requested Apple's design system. This release follows Apple HIG layout and typography guidance, with Apple Photos as the confirmed interface reference.

Mode: Experience. The artwork leads; the interface behaves like a familiar media library.

System typography using -apple-system and platform fallbacks. Restrained hierarchy, readable 13–17px controls and metadata, 28px section titles. Neutral grouped surfaces, subtle separators, blue selection and clear focus. No display-serif slogans, letter-spaced captions, arrow decoration, or numbered catalog labels in the main grid.

Desktop: persistent collection sidebar, compact toolbar, artwork grid and a full-window viewer. Phone: compact header, collection picker, two-column grid and full-frame viewer. Spatial exploration is a secondary view, retaining the same artwork and navigation.

Apple HIG references: https://developer.apple.com/design/human-interface-guidelines/layout and https://developer.apple.com/design/human-interface-guidelines/typography . This is an HIG-informed web interface, not native SwiftUI and not an Apple product.

Mobile discovery: the Spatial view uses a vertically navigated CSS 3D artwork deck on screens up to 700px. The current image remains complete and large; adjacent works sit behind it and move forward on a vertical swipe. Theme tabs, on-device saves, native sharing/copy-link and a route back to All works follow familiar social discovery patterns. There are no invented popularity counts or personalized ranking claims. Desktop keeps the Three.js exhibition. Reduced motion uses direct card changes.
