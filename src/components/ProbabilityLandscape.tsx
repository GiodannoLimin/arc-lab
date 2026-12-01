import { useId } from "react";
import {
  LANDSCAPE_SAMPLES,
  REBOUND_LANDSCAPE_SAMPLES,
  type Landscape,
  type LandscapeObjective,
} from "../science/landscape";
import type { Candidate, Result } from "../science/statistics";

const pct = (p: number) => (100 * p).toFixed(1) + "%";

type Props = {
  map: Landscape | null;
  result: Result;
  stale: boolean;
  objective: LandscapeObjective;
  selectObjective: (objective: LandscapeObjective) => void;
  reboundBest?: { angle: number; speed: number; aim: number };
  reboundBestSameSpin: boolean;
  aim: number;
  selectAim: (value: number) => void;
  run: () => void;
  cancel: () => void;
  progress: string | null;
  error: string;
  index: number;
  selectIndex: (i: number) => void;
  load: (cell: Candidate) => void;
  close: () => void;
};

export default function ProbabilityLandscape(p: Props) {
  const id = useId();
  const map = p.map;
  const cell = map?.cells[p.index];
  const physical = map?.objective === "rebounds";
  const objectiveLabel = (objective: LandscapeObjective) =>
    objective === "clean" ? "Clean shots" : "Confirmed baskets";
  const markers: {
    angle: number;
    speed: number;
    aim: number;
    label: string;
    color: string;
  }[] = [
    { ...p.result.baseline, label: "Minimum speed", color: "#ffca84" },
    { ...p.result.best, label: "Clean best found", color: "#fff2d8" },
  ];
  if (physical && p.reboundBest && p.reboundBestSameSpin)
    markers.push({
      ...p.reboundBest,
      label: "Rebound best found",
      color: "#edacd4",
    });
  const maxP = map ? Math.max(...map.cells.map(({ p }) => p)) : 0;
  const left = 75,
    top = 16,
    width = 535,
    height = 255;
  const dx = width / (map?.angles.length ?? 1),
    dy = height / (map?.speeds.length ?? 1);
  const pos = (angle: number, speed: number) => ({
    x:
      left +
      dx / 2 +
      ((angle - map!.angles[0]) / (map!.angles[1] - map!.angles[0])) * dx,
    y:
      top +
      height -
      dy / 2 -
      ((speed - map!.speeds[0]) / (map!.speeds[1] - map!.speeds[0])) * dy,
  });
  const rowLength = map?.angles.length ?? 1;
  const move = (key: string) => {
    if (!map) return;
    const column = p.index % rowLength,
      row = Math.floor(p.index / rowLength);
    if (key === "ArrowLeft")
      p.selectIndex(row * rowLength + Math.max(0, column - 1));
    if (key === "ArrowRight")
      p.selectIndex(row * rowLength + Math.min(rowLength - 1, column + 1));
    if (key === "ArrowUp")
      p.selectIndex(
        Math.min(map.speeds.length - 1, row + 1) * rowLength + column,
      );
    if (key === "ArrowDown")
      p.selectIndex(Math.max(0, row - 1) * rowLength + column);
  };
  return (
    <section className="landscape-view" aria-label="Probability landscape">
      <div className="plot-heading">
        <div>
          <h2>Probability landscape</h2>
          <p>Angle and speed at a fixed horizontal aim</p>
        </div>
        <button onClick={p.close}>Back to court</button>
      </div>
      <div className="plot-controls">
        <label>
          Scoring objective{" "}
          <select
            value={p.objective}
            onChange={(e) =>
              p.selectObjective(e.target.value as LandscapeObjective)
            }
          >
            <option value="clean">Clean shots</option>
            <option value="rebounds">Confirmed baskets</option>
          </select>
        </label>
        <label>
          Aim slice{" "}
          <select value={p.aim} onChange={(e) => p.selectAim(+e.target.value)}>
            {[
              ...new Set([
                0,
                p.result.best.aim,
                -0.35,
                0.35,
                p.result.config.shot.aim,
                p.reboundBest?.aim ?? 0,
              ]),
            ].map((aim) => (
              <option key={aim} value={aim}>
                {aim.toFixed(2)}°
              </option>
            ))}
          </select>
        </label>
        {p.progress ? (
          <button onClick={p.cancel}>Cancel landscape</button>
        ) : (
          <button onClick={p.run}>
            {map?.aim === p.aim && map.objective === p.objective
              ? "Recompute slice"
              : "Compute slice"}
          </button>
        )}
        {p.progress && <span role="status">{p.progress}</span>}
      </div>
      {p.error && <p role="alert">{p.error}</p>}
      {p.stale && (
        <p className="experiment-stale">
          This map shows its saved setup. Recompute for updated spin. Run a new
          comparison first if geometry or errors changed.
        </p>
      )}
      {map && (map.aim !== p.aim || map.objective !== p.objective) && (
        <p>
          Showing {objectiveLabel(map.objective).toLowerCase()} at{" "}
          {map.aim.toFixed(2)}°. Compute the selected slice to update it.
        </p>
      )}
      {map && cell ? (
        <>
          <svg
            className="landscape-chart"
            viewBox="0 0 640 324"
            role="group"
            tabIndex={0}
            aria-label="Probability grid. Use arrow keys to select a cell."
            onKeyDown={(e) => {
              if (
                ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(
                  e.key,
                )
              ) {
                e.preventDefault();
                move(e.key);
              }
            }}
          >
            <defs>
              <clipPath id={id}>
                <rect x={left} y={top} width={width} height={height} />
              </clipPath>
            </defs>
            <g clipPath={`url(#${id})`}>
              {map.cells.map((c, i) => {
                const { x, y } = pos(c.angle, c.speed);
                const strength = maxP ? c.p / maxP : 0;
                return (
                  <rect
                    key={i}
                    x={x - dx / 2}
                    y={y - dy / 2}
                    width={dx + 0.02}
                    height={dy + 0.02}
                    fill={`rgb(${Math.round(31 + 86 * strength)} ${Math.round(40 + 177 * strength)} ${Math.round(47 + 175 * strength)})`}
                    onClick={() => p.selectIndex(i)}
                  />
                );
              })}
              <polyline
                points={map.required
                  .flatMap((v, i) => {
                    if (v === null) return [];
                    const { x, y } = pos(map.angles[i], v);
                    return `${x},${y}`;
                  })
                  .join(" ")}
                fill="none"
                stroke="#f4d6a2"
                strokeDasharray="5 5"
                pointerEvents="none"
              />
              {markers.map((strategy, i) => {
                const { x, y } = pos(strategy.angle, strategy.speed);
                const slice = Math.abs(strategy.aim - map.aim) < 1e-8;
                return i === 0 ? (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r={7}
                    stroke={strategy.color}
                    strokeWidth="2.5"
                    fill={slice ? strategy.color : "none"}
                    pointerEvents="none"
                  />
                ) : (
                  <rect
                    key={i}
                    x={x - 6}
                    y={y - 6}
                    width={12}
                    height={12}
                    transform={`rotate(45 ${x} ${y})`}
                    stroke={strategy.color}
                    strokeWidth="2.5"
                    fill={slice ? strategy.color : "none"}
                    pointerEvents="none"
                  />
                );
              })}
              <rect
                x={pos(cell.angle, cell.speed).x - dx / 2 + 1}
                y={pos(cell.angle, cell.speed).y - dy / 2 + 1}
                width={dx - 2}
                height={dy - 2}
                fill="none"
                stroke="white"
                strokeWidth="2"
                pointerEvents="none"
              />
            </g>
            {map.angles
              .filter((_, i) => i % 5 === 0)
              .map((a) => (
                <text
                  key={a}
                  x={pos(a, map.speeds[0]).x}
                  y={291}
                  textAnchor="middle"
                >
                  {a.toFixed(0)}°
                </text>
              ))}
            {map.speeds
              .filter((_, i) => i % 6 === 0)
              .map((v) => (
                <text
                  key={v}
                  x={left - 9}
                  y={pos(map.angles[0], v).y + 4}
                  textAnchor="end"
                >
                  {v.toFixed(2)}
                </text>
              ))}
            <text x={left + width / 2} y={315} textAnchor="middle">
              Intended launch angle
            </text>
            <text
              x={17}
              y={top + height / 2}
              transform={`rotate(-90 17 ${top + height / 2})`}
              textAnchor="middle"
            >
              Speed (m/s)
            </text>
          </svg>
          <div className="plot-legend">
            <span className="plot-scale" /> 0–{pct(maxP)}
            {markers.map((marker, i) => (
              <span key={marker.label} style={{ color: marker.color }}>
                {i === 0 ? "● " : "◆ "}
                {marker.label}
              </span>
            ))}
            <span>┄ Center-target speed, zero aim</span>
          </div>
          <div className="plot-selection" aria-live="polite">
            <strong>
              {cell.angle.toFixed(1)}° · {cell.speed.toFixed(2)} m/s ·{" "}
              {map.aim.toFixed(2)}° aim
            </strong>
            <span>
              {objectiveLabel(map.objective)} {pct(cell.p)} · 95% Wilson
              interval {pct(cell.lo)}–{pct(cell.hi)} · n ={" "}
              {cell.n.toLocaleString()}
            </span>
            {physical && (
              <span>
                {cell.unresolved} unresolved · bounds {pct(cell.p)}–
                {pct(cell.upperProbability!)}
              </span>
            )}
            <button onClick={() => p.load(cell)}>Try selected shot</button>
          </div>
          <p className="plot-note">
            {map.angles.length} × {map.speeds.length} sampled cells ·{" "}
            {map.aim.toFixed(2)}° aim · seed {map.seed} ·{" "}
            {(map.elapsed / 1000).toFixed(1)} s. Hollow markers show other aim
            slices. The grid uses a separate stream and pointwise intervals.
            {physical &&
              ` Fixed spin ${(Math.hypot(...Object.values(map.angularVelocity)) / (2 * Math.PI)).toFixed(1)} rev/s. Coarse physical sampling produces a noisier map.`}
          </p>
        </>
      ) : (
        <p className="plot-empty">
          Compute a slice to evaluate{" "}
          {(p.objective === "clean"
            ? LANDSCAPE_SAMPLES
            : REBOUND_LANDSCAPE_SAMPLES
          ).toLocaleString()}{" "}
          trials per cell using the saved experiment geometry and errors.
        </p>
      )}
    </section>
  );
}
