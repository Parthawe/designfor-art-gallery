# Spatial atlas release plan

The existing 156-work archive remains the source. Desktop opens a composed, bounded Three.js exhibition with five works at different depths; phones and reduced-motion visitors open the semantic archive first. Artwork colors and complete 4:5 compositions remain unchanged.

Four thematic passages connect scale, thresholds, offerings and the elements across the original collections. Dragging changes the viewpoint; zoom, reset, random discovery and visitor-local rearrangement offer bounded ways to explore. Every passage also has keyboard-accessible artwork links.

The single manifest preserves IDs, source titles, source collections and all 88 recovered captions exactly. Filename-derived titles remain catalog labels. No original production PNGs, references, profile studies, video frames, unverified supplemental paintings, inferred creation dates or posting-status claims enter the public manifest.

Vite and TypeScript build the interface; Three.js is lazy-loaded with five active textures. Full-frame pages use permanent /work/<id> addresses and retain browsing state in the URL. The build emits static HTML for all 156 addresses, preserving refresh behavior without requiring a hosting rewrite.

Acceptance covers all image opens, search/filter/empty states, browser history, keyboard access, phone layout, reduced motion, WebGL creation failure, image failure recovery, reset, random discovery and sharing. Publish the same commit to the dedicated Parthawe/designfor-art-gallery GitHub repository and existing public Sites project. No custom domain changes.

Original reference research is retained here as context: New Art City (https://newart.city/), ART+COM floating.numbers (https://artcom.de/en/?project=floating-numbers), and the Mnemosyne Atlas at Cornell (https://warburg.library.cornell.edu/about/). These informed spatial discovery and image relationships; their artwork is not used as gallery assets.
