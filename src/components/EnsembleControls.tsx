import { BALL_RADIUS, COURTS, type League } from "../science/physics";
import type { EnsemblePath } from "../visualization/ensemble";

type Props = {
  paths: EnsemblePath[];
  league: League;
  seed: number;
  count: number;
  selectCount: (count: number) => void;
  selected: number;
  selectPath: (index: number) => void;
};

export default function EnsembleControls(p: Props) {
  const selected = p.paths[p.selected];
  const valid = p.paths.filter((path) => path.valid).length;
  const crosses = p.paths.flatMap((path, index) =>
    path.crossing ? [{ ...path.crossing, index, success: path.success }] : [],
  );
  const inner = COURTS[p.league].inner;
  const extent =
    1.12 *
    Math.max(
      inner,
      ...crosses.flatMap(({ x, z }) => [Math.abs(x), Math.abs(z)]),
    );
  const radius = (value: number) => (value * 77) / extent;
  return (
    <div className="ensemble-controls">
      <div className="ensemble-fields">
        <label>
          Sampled releases
          <select
            value={p.count}
            onChange={(e) => p.selectCount(+e.target.value)}
          >
            {[12, 24, 48, 72].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Inspect release
          <select
            value={p.selected}
            onChange={(e) => p.selectPath(+e.target.value)}
          >
            <option value={-1}>No sample highlighted</option>
            {p.paths.map((path, i) => (
              <option key={i} value={i}>
                {i + 1} ·{" "}
                {path.success
                  ? "Swish"
                  : path.valid
                    ? "Miss"
                    : "Invalid release"}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="sample-key">
        <span>
          <i />
          Nominal
        </span>
        <span>
          <i />
          Swish
        </span>
        <span>
          <i />
          Miss
        </span>
      </p>
      <p className="sample-note">
        Seed {p.seed}. {valid} drawable paths from {p.count} unfiltered draws.
        The preview count is separate from the experiment trial budget.
      </p>
      {selected && (
        <dl className="sample-detail">
          <div>
            <dt>Actual angle</dt>
            <dd>{selected.shot.angle.toFixed(2)}°</dd>
          </div>
          <div>
            <dt>Actual speed</dt>
            <dd>{selected.shot.speed.toFixed(2)} m/s</dd>
          </div>
          <div>
            <dt>Actual aim</dt>
            <dd>{selected.shot.aim.toFixed(2)}°</dd>
          </div>
        </dl>
      )}
      <details className="crossing-detail">
        <summary>Inspect hoop-plane crossings</summary>
        <svg
          viewBox="0 0 220 205"
          role="img"
          aria-label={`Overhead plot of ${crosses.length} pre-contact hoop-plane crossings`}
        >
          <line x1="22" x2="198" y1="95" y2="95" stroke="#8d9894" />
          <line x1="110" x2="110" y1="11" y2="179" stroke="#8d9894" />
          <circle
            cx="110"
            cy="95"
            r={radius(inner)}
            stroke="#7d5138"
            fill="none"
            strokeWidth="2"
          />
          <circle
            cx="110"
            cy="95"
            r={radius(inner - BALL_RADIUS)}
            stroke="#7d5138"
            fill="none"
            strokeDasharray="3 3"
          />
          {crosses.map((c) => (
            <circle
              key={c.index}
              cx={110 + radius(c.x)}
              cy={95 - radius(c.z)}
              r={p.selected === c.index ? 5 : 2.6}
              fill={c.success ? "#187c9a" : "#a45823"}
              stroke={p.selected === c.index ? "#161c1f" : "none"}
            />
          ))}
          <text x="201" y="99">
            x
          </text>
          <text x="114" y="14">
            z
          </text>
          <text x="110" y="194" textAnchor="middle">
            ±{extent.toFixed(2)} m shown
          </text>
        </svg>
        <p>
          {crosses.length} descending crossings before contact. The solid circle
          shows the inner rim. The dashed circle subtracts the ball radius. Full
          passage still requires clearance throughout the approach and exit.
        </p>
      </details>
    </div>
  );
}
