import { useMemo, useState } from "react";
import {
  at,
  BALL_RADIUS,
  cleanShot,
  COURTS,
  G,
  initial,
  rad,
  requiredSpeed,
  WIRE,
  type League,
  type Shot,
} from "../science/physics";
import { normals, perturb } from "../science/statistics";

/** A side-plane projection of the same center-targeting equations used in the experiment. */
export function TargetGeometry({
  shot,
  league,
}: {
  shot: Shot;
  league: League;
}) {
  const court = COURTS[league];
  const targetHeight = court.height - WIRE;
  const feasibleAngle = Math.max(
    15,
    Math.ceil(
      (Math.atan2(targetHeight - shot.height, shot.distance) * 180) / Math.PI,
    ) + 1,
  );
  const [angle, setAngle] = useState(
    Math.max(feasibleAngle, Math.min(80, Math.round(shot.angle))),
  );
  const speed = requiredSpeed(shot.distance, shot.height, angle, targetHeight);
  const candidate = { ...shot, angle, speed, bearing: 0, aim: 0 };
  const { v } = initial(candidate);
  const t = shot.distance / (speed * Math.cos(rad(angle)));
  const entryAngle = (Math.atan2(G * t - v.y, -v.z) * 180) / Math.PI;
  const apex = at(candidate, Math.min(t, v.y / G)).y;
  // Equal scales in physical meters preserve the drawn angles and ring geometry.
  const scale = Math.min(290 / (shot.distance + 1), 166 / (apex + 0.4));
  const heightStep = scale < 16 ? 2 : 1;
  const floor = 208;
  const releaseX = 213 - (shot.distance * scale) / 2;
  const hoopX = releaseX + shot.distance * scale;
  const y = (height: number) => floor - height * scale;
  const path = Array.from({ length: 65 }, (_, i) => {
    const point = at(candidate, (t * i) / 64);
    return `${releaseX + (shot.distance - point.z) * scale},${y(point.y)}`;
  }).join(" ");
  const clears = cleanShot({ ...candidate, bearing: shot.bearing }, league);
  const tangentSlope = (v.y - G * t) / -v.z;
  const tangentLength = 20 / Math.hypot(1, tangentSlope);
  return (
    <figure className="science-figure">
      <figcaption id="target-figure-caption">
        <strong>One target, many possible arcs</strong>
        <span>
          Fixed release height and distance. The curve shows the collision-free
          centerline up to arrival at the target. The clearance readout uses
          your selected bearing and checks the whole flight.
        </span>
      </figcaption>
      <svg
        viewBox="0 0 420 240"
        role="img"
        aria-labelledby="target-figure-caption"
      >
        <line x1="45" x2="398" y1={floor} y2={floor} className="science-axis" />
        <line x1="45" x2="45" y1="34" y2={floor} className="science-axis" />
        {Array.from(
          { length: Math.floor(174 / (scale * heightStep)) + 1 },
          (_, i) => {
            const height = i * heightStep;
            return (
              <g key={height}>
                <line
                  x1="39"
                  x2="45"
                  y1={y(height)}
                  y2={y(height)}
                  className="science-axis"
                />
                <text x="33" y={y(height) + 4} textAnchor="end">
                  {height}
                </text>
              </g>
            );
          },
        )}
        <line
          x1={releaseX}
          x2={releaseX}
          y1={y(shot.height)}
          y2={floor}
          className="science-guide-line"
        />
        <line
          x1={hoopX}
          x2={hoopX}
          y1={y(targetHeight)}
          y2={floor}
          className="science-guide-line"
        />
        <line
          x1="45"
          x2={hoopX}
          y1={y(targetHeight)}
          y2={y(targetHeight)}
          className="science-guide-line"
        />
        <polyline points={path} className="science-curve" />
        <circle
          cx={releaseX}
          cy={y(shot.height)}
          r="4"
          className="science-marker"
        />
        {[-1, 1].map((sign) => (
          <circle
            key={sign}
            cx={hoopX + sign * (court.inner + WIRE) * scale}
            cy={y(targetHeight)}
            r={WIRE * scale}
            className="science-hoop"
          />
        ))}
        <line
          x1={hoopX - tangentLength}
          y1={y(targetHeight) + tangentLength * tangentSlope}
          x2={hoopX + tangentLength}
          y2={y(targetHeight) - tangentLength * tangentSlope}
          className="science-tangent"
        />
        <circle
          cx={hoopX}
          cy={y(targetHeight)}
          r="3"
          className="science-target"
        />
        <text x="30" y="23">
          Height above floor (m)
        </text>
        <text x={releaseX} y="231" textAnchor="middle">
          Release
        </text>
        <text x={hoopX} y="231" textAnchor="middle">
          Hoop
        </text>
      </svg>
      <label className="science-figure-control">
        <span>
          Launch angle <output>{angle}°</output>
        </span>
        <input
          type="range"
          min={feasibleAngle}
          max={80}
          value={angle}
          onChange={(event) => setAngle(+event.target.value)}
        />
      </label>
      <dl className="science-readouts">
        <div>
          <dt>Required speed</dt>
          <dd>{speed.toFixed(2)} m/s</dd>
        </div>
        <div>
          <dt>{entryAngle >= 0 ? "Downward arrival" : "Upward arrival"}</dt>
          <dd>{Math.abs(entryAngle).toFixed(1)}°</dd>
        </div>
        <div>
          <dt>Target arrival</dt>
          <dd>{t.toFixed(2)} s</dd>
        </div>
        <div>
          <dt>Clean-shot rule</dt>
          <dd>{clears ? "Swish" : "Fails clearance"}</dd>
        </div>
      </dl>
    </figure>
  );
}

const referenceRelease: Shot = {
  angle: 52,
  speed: 9,
  height: 2,
  distance: 6.75,
  bearing: 0,
  aim: 0,
};

export function CorrelatedErrors() {
  const [correlation, setCorrelation] = useState(0.6);
  const noise = useMemo(() => normals(80, 42), []);
  const points = Array.from({ length: 80 }, (_, i) =>
    perturb(
      referenceRelease,
      { angle: 1.5, speed: 0.12, aim: 0, correlation },
      noise,
      i,
    ),
  );
  const x = (errorSD: number) => 219 + errorSD * 42;
  const y = (errorSD: number) => 111 - errorSD * 23;
  const radius = Math.sqrt(-2 * Math.log(0.05));
  const ellipse = Array.from({ length: 65 }, (_, i) => {
    const angle = (i / 64) * 2 * Math.PI;
    const z1 = radius * Math.cos(angle);
    const z2 = radius * Math.sin(angle);
    return `${x(z1)},${y(correlation * z1 + Math.sqrt(1 - correlation ** 2) * z2)}`;
  }).join(" ");
  return (
    <figure className="science-figure">
      <figcaption id="error-figure-caption">
        <strong>How correlation changes the release cloud</strong>
        <span>
          80 seeded samples with angle SD 1.5° and speed SD 0.12 m/s. The
          contour contains 95% of the assumed joint distribution.
        </span>
      </figcaption>
      <svg
        viewBox="0 0 420 240"
        role="img"
        aria-labelledby="error-figure-caption"
      >
        <text x="34" y="21">
          Speed error (m/s)
        </text>
        <line x1="50" x2="387" y1={y(0)} y2={y(0)} className="science-axis" />
        <line x1={x(0)} x2={x(0)} y1="29" y2="190" className="science-axis" />
        <polygon points={ellipse} className="science-ellipse" />
        {points.map((point, i) => (
          <circle
            key={i}
            cx={x((point.angle - referenceRelease.angle) / 1.5)}
            cy={y((point.speed - referenceRelease.speed) / 0.12)}
            r="2.5"
            className="science-sample"
          />
        ))}
        <circle cx={x(0)} cy={y(0)} r="4" className="science-target" />
        <text x="50" y={y(0) + 19}>
          −6°
        </text>
        <text x="388" y={y(0) + 19} textAnchor="end">
          +6°
        </text>
        <text x={x(0) + 9} y={y(3)} dominantBaseline="middle">
          +0.36
        </text>
        <text x={x(0) + 9} y={y(-3)} dominantBaseline="middle">
          −0.36
        </text>
        <text x={x(0)} y="223" textAnchor="middle">
          Angle error (°)
        </text>
      </svg>
      <label className="science-figure-control">
        <span>
          Angle–speed correlation <output>{correlation.toFixed(2)}</output>
        </span>
        <input
          type="range"
          min="-0.9"
          max="0.9"
          step="0.05"
          value={correlation}
          onChange={(event) => setCorrelation(+event.target.value)}
        />
      </label>
    </figure>
  );
}
