/* One shared inline SVG filter set for every paper object on the site.
   Mounted exactly once in App.tsx — reference the ids from CSS/JSX:

     filter: url(#pp-deckle)   → torn/deckled paper edges (STATIC layers only)
     <GrainLayer />            → a static fibre/grain overlay (multiply blend)

   Rules of the house: heavy filters only on static layers; anything
   that moves animates transform/opacity only.                        */

export function PaperDefs() {
  return (
    <svg className="paper-defs" aria-hidden="true" focusable="false">
      <defs>
        {/* soft irregular edge — displaces the outline of a static paper layer */}
        <filter id="pp-deckle" x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.035 0.055"
            numOctaves="3"
            seed="5"
            result="edgeNoise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="edgeNoise"
            scale="7"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>

        {/* fibres + grain baked into a static surface (feTurbulence →
            feDiffuseLighting → multiply over the source) */}
        <filter id="pp-grain" x="-4%" y="-4%" width="108%" height="108%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="4"
            seed="17"
            result="fibres"
          />
          <feDiffuseLighting
            in="fibres"
            lightingColor="#ffffff"
            surfaceScale="1.1"
            result="lit"
          >
            <feDistantLight azimuth="48" elevation="72" />
          </feDiffuseLighting>
          <feComposite
            in="lit"
            in2="SourceGraphic"
            operator="arithmetic"
            k1="1"
            k2="0"
            k3="0"
            k4="0"
          />
        </filter>

        {/* loose noise used by <GrainLayer /> overlays */}
        <filter id="pp-noise" x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.85"
            numOctaves="3"
            seed="11"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>
    </svg>
  );
}

/** a static grain/fibre overlay — drop it inside any paper element */
export function GrainLayer({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`grain-layer ${className}`}
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="none"
    >
      <rect width="100%" height="100%" filter="url(#pp-noise)" />
    </svg>
  );
}
