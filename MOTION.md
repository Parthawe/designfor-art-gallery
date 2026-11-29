# Motion update

Focal interaction: spatial navigation and artwork repositioning. Camera and artwork positions use elapsed-time exponential damping so the response stays consistent at different refresh rates. Dragging uses a faster response than released motion; rearrange and reset settle without overshoot.

Continuity: retain unchanged thumbnail elements across navigation. Artwork opening uses a short image/surface transition; grid and spatial view changes use a bounded view transition when supported. Image changes wait for decode before fading to the new work, preserving the previous image while loading.

Feedback: short control feedback and a decelerating mobile drawer. No grid stagger, perpetual parallax or decorative loops.

Budget: five active textures; textures uploaded during loading; device pixel ratio capped at 1.5 for the canvas. Rendering stops when settled or the document is hidden. Reduced-motion visitors get immediate updates.
