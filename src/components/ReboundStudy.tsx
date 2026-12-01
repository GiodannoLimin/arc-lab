import type {
  OutcomeCounts,
  ReboundExperimentResult,
  StrategyId,
} from "../science/reboundExperiment";

export const strategyNames: Record<StrategyId, string> = {
  minimum: "Minimum speed",
  clean: "Best clean shot",
  rebound: "Best rebound search",
};

const outcomes: { key: keyof OutcomeCounts; label: string; color: string }[] = [
  { key: "swish", label: "Swish", color: "#75d9de" },
  { key: "rim", label: "Rim", color: "#cb986c" },
  { key: "backboard", label: "Board", color: "#f2c779" },
  { key: "miss", label: "Miss", color: "#6b7b80" },
  { key: "unresolved", label: "Unresolved", color: "#e3b9c8" },
  { key: "invalid", label: "Invalid", color: "#faf0da" },
];
const pct = (value: number) => (100 * value).toFixed(1) + "%";
const pp = (value: number) => (100 * value).toFixed(1);
type Props = {
  data: ReboundExperimentResult | null;
  search: number;
  setSearch: (n: number) => void;
  validation: number;
  setValidation: (n: number) => void;
  progress: string | null;
  error: string;
  stale: boolean;
  spin: number;
  run: () => void;
  cancel: () => void;
  close: () => void;
  compare: (id: "clean" | "rebound") => void;
};

export default function ReboundStudy(p: Props) {
  const data = p.data;
  const valid = data?.validationSamples ?? 1;
  return (
    <section className="rebound-study" aria-label="Rebound scoring experiment">
      <div className="plot-heading">
        <div>
          <h2>Rebound scoring experiment</h2>
          <p>Headless collision solver · experimental trial budget</p>
        </div>
        <button onClick={p.close}>Back to court</button>
      </div>
      <p>
        Search for confirmed baskets including clean swishes, rim assists, and
        bank shots. Compare all three intended releases under the same saved
        error distribution and fixed release spin ({p.spin.toFixed(1)} rev/s for
        the next run).
      </p>
      <div className="plot-controls">
        <label>
          Search draws / candidate{" "}
          <select
            value={p.search}
            onChange={(e) => p.setSearch(+e.target.value)}
          >
            {[64, 128, 256, 512].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Validation draws / strategy{" "}
          <select
            value={p.validation}
            onChange={(e) => p.setValidation(+e.target.value)}
          >
            {[256, 512, 1024, 2048].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        {p.progress ? (
          <button onClick={p.cancel}>Cancel rebound experiment</button>
        ) : (
          <button onClick={p.run}>Run rebound experiment</button>
        )}
        {p.progress && <span role="status">{p.progress}</span>}
      </div>
      {p.error && <p role="alert">{p.error}</p>}
      {p.stale && (
        <p className="experiment-stale" role="status">
          Saved run uses the previous settings. Recalculate the clean-shot study
          for updated geometry or errors, then rerun the rebound study.
        </p>
      )}
      {data && (
        <>
          <p>
            {data.searchCandidates} search candidates · {valid.toLocaleString()}{" "}
            fresh draws per strategy · {data.shots.toLocaleString()} trials
            total · {(data.elapsed / 1000).toFixed(2)} s. Validation seed{" "}
            {data.validationSeed}.
          </p>
          <dl
            className="rebound-mobile-summary"
            aria-label="Confirmed baskets by strategy"
          >
            {data.strategies.map((strategy) => (
              <div key={strategy.id}>
                <dt>{strategyNames[strategy.id]}</dt>
                <dd>{pct(strategy.scoring.p)}</dd>
              </div>
            ))}
          </dl>
          <div className="rebound-strategies">
            {data.strategies.map((s) => (
              <article key={s.id}>
                <h3>{strategyNames[s.id]}</h3>
                <p>
                  {s.shot.angle.toFixed(2)}° · {s.shot.speed.toFixed(3)} m/s ·{" "}
                  {s.shot.aim.toFixed(2)}° aim
                </p>
                <dl>
                  <dt>Confirmed physical baskets</dt>
                  <dd>
                    <strong>{pct(s.scoring.p)}</strong> · 95% CI{" "}
                    {pct(s.scoring.lo)}–{pct(s.scoring.hi)}
                  </dd>
                  <dt>Clean-shot baseline</dt>
                  <dd>
                    {pct(s.clean.p)} · 95% CI {pct(s.clean.lo)}–
                    {pct(s.clean.hi)}
                  </dd>
                  <dt>Unresolved frequency</dt>
                  <dd>
                    {pct(s.counts.unresolved / valid)}
                    {s.counts.unresolved > 0 && (
                      <>
                        {" "}
                        · sample bounds {pct(s.scoring.p)}–
                        {pct(s.upperProbability)}
                      </>
                    )}
                  </dd>
                </dl>
                <div className="outcome-bar" aria-hidden="true">
                  {outcomes.map(({ key, color }) => (
                    <span
                      key={key}
                      style={{
                        width: pct(s.counts[key] / valid),
                        background: color,
                      }}
                    />
                  ))}
                </div>
                <div className="outcome-legend">
                  {outcomes.map(({ key, label, color }) => (
                    <span key={key}>
                      <b style={{ color }}>{label}</b> {s.counts[key]}
                    </span>
                  ))}
                </div>
                {s.id !== "minimum" && (
                  <button
                    className="rebound-stage-button"
                    onClick={() => p.compare(s.id as "clean" | "rebound")}
                  >
                    Compare with minimum in 3D
                  </button>
                )}
              </article>
            ))}
          </div>
          <details>
            <summary>Paired differences and unresolved bounds</summary>
            {data.differences.map((d) => (
              <p key={d.from + d.to}>
                {strategyNames[d.to]} minus {strategyNames[d.from]} ·{" "}
                {pp(d.value)} pp (approx. paired 95% interval {pp(d.lo)} to{" "}
                {pp(d.hi)} pp). Sample endpoints with unknown outcomes{" "}
                {pp(d.lowerProbability)} to {pp(d.upperProbability)} pp.
              </p>
            ))}
          </details>
          <p>
            Unresolved attempts stay in the denominator. The upper sample
            endpoint counts all unresolved attempts as baskets. Wilson intervals
            measure sampling variation of confirmed outcomes. The bounded search
            may select the same release as another strategy.
          </p>
        </>
      )}
    </section>
  );
}
