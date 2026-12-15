const route =
  "M120 100 C220 110 260 150 340 130 S470 110 540 150 S680 250 640 300 S520 300 450 280 S330 290 260 340 S160 350 150 270 S200 220 270 215 S380 200 440 230";

export default function ExploreMapSign() {
  return (
    <div id="subway" className="o">
      <div className="subwrap">
        <div className="sub">
          <div className="subhead">
            <span className="bullet">R</span>
            <h2>Explore Rev UC</h2>
            <span className="dest">Express to 1819 Innovation Hub ▶</span>
          </div>

          <div className="map">
            <svg viewBox="0 0 800 420" role="img" aria-label="Map of the venue">
              <path id="route" className="road-line" d={route} />
              <path className="road-in" d={route} />
              <g id="train" />
              <g id="nodes">
                <g className="node" tabIndex={0} data-p="a" data-t="Check-in: pick up your badge and meet your team.">
                  <circle cx="120" cy="100" r="16" />
                  <text x="120" y="76">Check-in</text>
                </g>
                <g className="node" tabIndex={0} data-p="a" data-t="Hacking floor: where teams build for the whole event.">
                  <circle cx="340" cy="130" r="16" />
                  <text x="340" y="106">Hack floor</text>
                </g>
                <g className="node" tabIndex={0} data-p="a" data-t="Workshops: short sessions on tools, APIs, and design.">
                  <circle cx="540" cy="150" r="16" />
                  <text x="540" y="126">Workshops</text>
                </g>
                <g className="node" tabIndex={0} data-p="b" data-t="Food and rest: meals, snacks, and a quiet corner.">
                  <circle cx="640" cy="300" r="16" />
                  <text x="640" y="330">Food + rest</text>
                </g>
                <g className="node" tabIndex={0} data-p="b" data-t="Mentors: drop in for help on a stuck project.">
                  <circle cx="260" cy="340" r="16" />
                  <text x="260" y="370">Mentors</text>
                </g>
                <g className="node" tabIndex={0} data-p="b" data-t="Demo stage: show what you built and meet the judges.">
                  <circle cx="440" cy="230" r="16" />
                  <text x="440" y="260">Demos</text>
                </g>
              </g>
            </svg>
          </div>

          <div id="cap" className="cap" aria-live="polite">
            Tap a stop to see what happens there.
          </div>
        </div>

        <div className="legs">
          <i />
          <i />
        </div>
      </div>
    </div>
  );
}