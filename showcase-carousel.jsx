// showcase-carousel.jsx — coded tab carousel of the app's review screens and System.
// Mounts into #carousel-root. Each screen is a web rebuild of the SwiftUI view it names
// (WeekReviewView, PhaseReviewView, RaceReviewView, TactSystemView), styled by console.css.
// Command and Trajectory are shown live higher up the page (hero + scroll-tour.js), so the
// carousel covers what happens after the runs: the review cadence, and the engine's status.
// One sample athlete runs through every screen and through the hero, so no number
// contradicts another: half marathon, goal 1:32:00, week 9 of 12, ACR 0.66 after a short
// week, so UNDERTRAINING proposes a longer long run. The race review is that athlete's
// previous block.

(function () {
  const { useState, useRef, useEffect } = React;

  // ─── Tabs metadata ─────────────────────────────────────────────────
  const tabs = [
    {
      num: '01',
      label: 'RUN REVIEW',
      tagline: 'The session, graded.',
      desc: 'Every synced run is graded against what was prescribed, as one number: compliance to prescription. Volume and intensity are weighted and shown, so the number visibly adds up. A run without enough data reads NO SCORE, never a filler number.',
      rows: [
        { k: 'Weights', v: 'Volume 60 · Intensity 40' },
        { k: 'Over 105%', v: 'Overreached' },
        { k: 'No basis', v: 'NO SCORE' },
      ],
    },
    {
      num: '02',
      label: 'WEEK REVIEW',
      tagline: 'The week, graded.',
      desc: 'When the week closes it is graded against the plan you accepted. Four weighted categories, each with its own verdict, so the number visibly adds up. A missed session counts as zero, never as a blank. Then the week ahead, checked against the rules before it starts.',
      rows: [
        { k: 'Weights', v: 'Vol 40 · Long 20 · Quality 20 · Easy 20' },
        { k: 'Missed session', v: 'Counts 0' },
        { k: 'Opens', v: 'Last session done, or 17:00' },
      ],
    },
    {
      num: '03',
      label: 'PHASE REVIEW',
      tagline: 'The phase, closed.',
      desc: 'When a phase ends, the same four categories run across all of its weeks. Beside them, the reads only a block shows: how the long run progressed, how often easy runs held their ceiling, which weekday gets missed, and fitness at each end of the phase.',
      rows: [
        { k: 'Grading', v: 'Same weights as the week' },
        { k: 'Closes', v: 'Last session done or passed' },
        { k: 'Race phase', v: 'Reviewed as a race' },
      ],
    },
    {
      num: '04',
      label: 'RACE REVIEW',
      tagline: 'The race, against the goal.',
      desc: 'Result against goal, and the goal against what the block supported on race eve, with the race kept out of its own evidence. How it was paced: halves, fade, heart-rate drift. Then the block\u2019s variances from plan, largest first. Stated, never claimed as causes.',
      rows: [
        { k: 'Verdict', v: 'Ahead · Goal met · Behind' },
        { k: 'Goal met', v: 'Within 1%' },
        { k: 'Causes', v: 'Never claimed' },
      ],
    },
  ];

  // ─── Shared atoms ─────────────────────────────────────────────────
  // Each screen is a module, not a phone: the one region of the app view that carries
  // its idea, on a raised card. Status reads from the colored verdict text alone.
  const Head = ({ l, r, rc = '' }) => (
    <div className="tc-head"><span className="l">{l}</span>{r && <span className={'r ' + rc}>{r}</span>}</div>
  );
  const ModHead = ({ l, r }) => (
    <div className="tc-mod-head"><span className="l">{l}</span><span className="r">{r}</span></div>
  );
  const Foot = ({ children }) => <div className="tc-provenance">{children}</div>;

  // ─── MODULE 01 — RUN REVIEW (one metric: compliance to prescription) ─
  // Week 9 Thursday work reps, the run the scroll section ends on. Volume 100% and
  // intensity 101%, weighted 0.6 / 0.4, read 100: inside the 90–105 band.
  function RunScreen() {
    return (
      <div className="tc-module">
        <ModHead l="Run review · Work reps" r="Wk 9 · Thu" />
        <div className="tc-verdict" style={{ paddingTop: 18 }}>
          <div className="word ok">ON TARGET</div>
          <div className="line">Six reps inside the prescribed pace. Distance as written.</div>
        </div>
        <div className="tc-thirds verdict-triple">
          <div><span className="k">Compliance</span><span className="v">100%</span></div>
          <div><span className="k">Vol ×0.6</span><span className="v">100%</span></div>
          <div><span className="k">Pace ×0.4</span><span className="v">101%</span></div>
        </div>
        <div className="tc-region" style={{ borderTop: '1px solid var(--border-soft)' }}>
          <Head l="Reps" r="6 × 1K" />
          <div className="tc-kv">
            <div><span>Prescribed</span><span className="v">5:55 /mi</span></div>
            <div><span>Average</span><span className="v">5:53 /mi</span></div>
            <div><span>Fastest · slowest</span><span className="v">5:49 · 5:58</span></div>
            <div><span>Distance</span><span className="v">6.0 of 6.0 mi</span></div>
          </div>
        </div>
        <Foot>Next session · Long run 11.0 → 12.5 mi · Proposed</Foot>
      </div>
    );
  }

  // ─── MODULE 02 — WEEK REVIEW (verdict + categories) ───────────────
  function ReviewScreen() {
    return (
      <div className="tc-module">
        <ModHead l="Week review · Week 8" r="11–17 May" />
        <div className="tc-verdict" style={{ paddingTop: 18 }}>
          <div className="word">SLIGHTLY UNDER</div>
          <div className="line">Wednesday’s intervals cut short. Long run and easy days held.</div>
        </div>
        <div className="tc-region tc-cats-wrap">
          <Head l="Categories" r="85% weighted" rc="warn" />
          <div className="tc-cats">
            <div><span className="n">Volume<small>×0.4</small></span><span className="p">86%</span><span className="w warn">SLIGHTLY UNDER</span></div>
            <div><span className="n">Long run<small>×0.2</small></span><span className="p">100%</span><span className="w ok">ON TARGET</span></div>
            <div><span className="n">Quality<small>×0.2</small></span><span className="p">60%</span><span className="w warn">UNDER TARGET</span></div>
            <div><span className="n">Easy runs<small>×0.2</small></span><span className="p">94%</span><span className="w ok">ON TARGET</span></div>
          </div>
        </div>
        <Foot>Week ahead · Week 9 · Clear on all rules</Foot>
      </div>
    );
  }

  // ─── MODULE 03 — PHASE REVIEW (verdict + categories + block reads) ─
  // Base, weeks 1–4: 91.9 of 92.6 mi run, one tempo missed (counts 0), so quality reads 75%.
  // Weighted 0.4·99 + 0.2·100 + 0.2·75 + 0.2·97 = 94, inside the 90–105 ON TARGET band.
  function PhaseScreen() {
    return (
      <div className="tc-module">
        <ModHead l="Phase review · Base" r="Wk 1–4" />
        <div className="tc-verdict" style={{ paddingTop: 18 }}>
          <div className="word ok">ON TARGET</div>
          <div className="line">Volume and long runs held. One tempo missed, in week 4.</div>
        </div>
        <div className="tc-region tc-cats-wrap">
          <Head l="Categories" r="94% weighted" />
          <div className="tc-cats">
            <div><span className="n">Volume<small>×0.4</small></span><span className="p">99%</span><span className="w ok">ON TARGET</span></div>
            <div><span className="n">Long run<small>×0.2</small></span><span className="p">100%</span><span className="w ok">ON TARGET</span></div>
            <div><span className="n">Quality<small>×0.2</small></span><span className="p">75%</span><span className="w warn">SLIGHTLY UNDER</span></div>
            <div><span className="n">Easy runs<small>×0.2</small></span><span className="p">97%</span><span className="w ok">ON TARGET</span></div>
          </div>
        </div>
        <div className="tc-region" style={{ borderTop: '1px solid var(--border-soft)' }}>
          <Head l="Block reads" r="Base" />
          <div className="tc-kv">
            <div><span>Long run</span><span className="v">8.0 → 10.0 mi</span></div>
            <div><span>Easy runs under ceiling</span><span className="v">11 of 12</span></div>
            <div><span>Missed by weekday</span><span className="v warn">Tue · 1</span></div>
            <div><span>Fitness · 5K-eq</span><span className="v">19:20 → 19:05</span></div>
          </div>
        </div>
        <Foot>Next · Build phase · Wk 5–9</Foot>
      </div>
    );
  }

  // ─── MODULE 04 — RACE REVIEW (result, pacing, block variances) ────
  // Previous block: goal 1:35:00, ran 1:35:12. 12 s is 0.2% of the goal, inside 1%: ON GOAL.
  function RaceScreen() {
    return (
      <div className="tc-module">
        <ModHead l="Race review · Half marathon" r="Previous block" />
        <div className="tc-verdict" style={{ paddingTop: 18 }}>
          <div className="word ok">GOAL MET</div>
          <div className="line">1:35:12 against a 1:35:00 goal. Race-eve projection 1:35:40.</div>
        </div>
        <div className="tc-thirds verdict-triple">
          <div><span className="k">1st half</span><span className="v">47:22</span></div>
          <div><span className="k">2nd half</span><span className="v">47:50</span></div>
          <div><span className="k">HR drift</span><span className="v">+4%</span></div>
        </div>
        <div className="tc-region" style={{ borderTop: '1px solid var(--border-soft)' }}>
          <Head l="Block variances" r="Largest first" />
          <div className="tc-kv">
            <div><span>Volume vs plan</span><span className="v warn">−9%</span></div>
            <div><span>Long runs</span><span className="v warn">5 of 6</span></div>
            <div><span>Quality sessions</span><span className="v">11 of 11</span></div>
          </div>
        </div>
        <Foot>Stated as variances · Never claimed as causes</Foot>
      </div>
    );
  }

  // ─── MODULE 04 — SYSTEM (gauge + rules) ───────────────────────────
  function SystemScreen() {
    const rules = [
      { n: 'Overload protection', t: 'ACR ≤ 1.50', c: '0.66' },
      { n: 'Intensity stack', t: '< 3 hard / 7d', c: '1' },
      { n: 'Recovery enforcement', t: '< 6d active', c: '1d' },
      { n: 'Undertraining push', t: 'ACR ≥ 0.70', c: '0.66', fired: true },
      { n: 'Ramp enforcement', t: '≤ 15% / wk', c: '+9%' },
    ];
    return (
      <div className="tc-module">
        <ModHead l="System · Engine status" r="Live" />
        <div className="tc-gauge" style={{ paddingTop: 16 }}>
          <div className="row"><span className="v">0.66</span><span className="band">ACR · BAND 0.80–1.30</span></div>
          <div className="bar" aria-hidden="true">
            <span className="ok-band" style={{ left: '40%', width: '25%' }}></span>
            <span className="mark" style={{ left: '33%' }}></span>
          </div>
          <div className="scale"><span>0.00</span><span>1.00</span><span>2.00</span></div>
        </div>
        <div className="tc-region" style={{ borderTop: '1px solid var(--border-soft)' }}>
          <Head l="Decision rules" r="Priority order" />
          <div className="tc-kv">
            {rules.map((r, i) => (
              <div key={i}>
                <span style={{ color: r.fired ? 'var(--text-primary)' : undefined }}>0{i + 1} · {r.n}</span>
                <span className={'v' + (r.fired ? ' warn' : '')}>{r.fired ? 'FIRED · ' : ''}{r.c} · TGT {r.t}</span>
              </div>
            ))}
          </div>
        </div>
        <Foot>Same inputs, same output · No AI</Foot>
      </div>
    );
  }

  const screens = [RunScreen, ReviewScreen, PhaseScreen, RaceScreen];

  // ─── Carousel shell — WAI-ARIA tabs ───────────────────────────────
  function Carousel() {
    const [active, setActive] = useState(0);
    const tabRefs = useRef([]);
    // Auto-advance: a thin bar fills along the active tab, and when it finishes the next
    // tab opens, looping. The bar is a CSS animation, so pausing it pauses the timer:
    // on hover or focus inside the carousel, and while the section is off screen. Tapping a
    // tab restarts its timer. No timer at all under reduced motion.
    const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rootRef = useRef(null);
    const [hold, setHold] = useState(false);
    const [seen, setSeen] = useState(false);
    const [cycle, setCycle] = useState(0);
    useEffect(() => {
      if (RM || !rootRef.current || !('IntersectionObserver' in window)) return;
      const io = new IntersectionObserver(es => setSeen(es[0].isIntersecting), { threshold: 0.35 });
      io.observe(rootRef.current);
      return () => io.disconnect();
    }, []);
    const go = (i) => { setActive(i); setCycle(c => c + 1); };
    const paused = hold || !seen;
    const Screen = screens[active];
    const tab = tabs[active];

    const onKey = (ev) => {
      let next = null;
      if (ev.key === 'ArrowRight') next = (active + 1) % tabs.length;
      else if (ev.key === 'ArrowLeft') next = (active - 1 + tabs.length) % tabs.length;
      else if (ev.key === 'Home') next = 0;
      else if (ev.key === 'End') next = tabs.length - 1;
      if (next === null) return;
      ev.preventDefault();
      go(next);
      tabRefs.current[next] && tabRefs.current[next].focus();
    };

    return (
      <div
        ref={rootRef}
        onMouseEnter={() => setHold(true)}
        onMouseLeave={() => setHold(false)}
        onFocus={() => setHold(true)}
        onBlur={(ev) => { if (!ev.currentTarget.contains(ev.relatedTarget)) setHold(false); }}
      >
        <div className="cx-tabs" role="tablist" aria-label="Tactician reviews" onKeyDown={onKey}>
          {tabs.map((t, i) => (
            <button
              key={t.num}
              ref={el => (tabRefs.current[i] = el)}
              type="button"
              role="tab"
              id={'cx-tab-' + i}
              aria-selected={i === active}
              aria-controls="cx-panel"
              tabIndex={i === active ? 0 : -1}
              className={'cx-tab' + (i === active ? ' on' : '')}
              onClick={() => go(i)}
            >
              <span className="num">{t.num}</span>
              <span className="lbl">{t.label}</span>
              {!RM && i === active && (
                <span className="cx-timer" aria-hidden="true">
                  <i
                    key={cycle}
                    style={{ animationPlayState: paused ? 'paused' : 'running' }}
                    onAnimationEnd={() => go((active + 1) % tabs.length)}
                  />
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="cx-stage" role="tabpanel" id="cx-panel" aria-labelledby={'cx-tab-' + active}>
          <div className="cx-desc">
            <h4>{tab.tagline}</h4>
            <p>{tab.desc}</p>
            <ul>
              {tab.rows.map((r, i) => (
                <li key={i}><span>{r.k}</span><span className="v">{r.v}</span></li>
              ))}
            </ul>
          </div>

          <div className="cx-phone-wrap">
            <div className="cx-module-slot" key={active}>
              <Screen />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Boot — Babel transforms scripts async so DOMContentLoaded may have
  // already fired by the time we get here. Check readyState first.
  function boot() {
    const el = document.getElementById('carousel-root');
    if (!el) return;
    ReactDOM.createRoot(el).render(<Carousel />);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
