export function DeckleFilter() {
  return (
    <svg aria-hidden width="0" height="0" style={{ position: "absolute" }}>
      <defs>
        <filter id="deckle-portrait">
          <feTurbulence
            type="turbulence"
            baseFrequency="0.04"
            numOctaves={3}
            seed={7}
            result="turb"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="turb"
            scale={3}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <filter id="deckle-card">
          <feTurbulence
            type="turbulence"
            baseFrequency="0.035"
            numOctaves={2}
            seed={12}
            result="turb"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="turb"
            scale={1.5}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
