import { COURTS, WIRE, requiredSpeed, type Vec } from "./physics";
import { evaluateReboundStrategy } from "./reboundExperiment";
import { estimate, normals, type Candidate, type Result } from "./statistics";

export const LANDSCAPE_SAMPLES = 10000;
export const REBOUND_LANDSCAPE_SAMPLES = 128;
export type LandscapeObjective = "clean" | "rebounds";
export type LandscapeRequest = {
  result: Result;
  aim: number;
  objective: LandscapeObjective;
  angularVelocity: Vec;
  reboundBest?: Pick<Candidate, "angle" | "speed">;
};
export type LandscapeCell = Candidate & {
  unresolved?: number;
  upperProbability?: number;
};
export type Landscape = {
  angles: number[];
  speeds: number[];
  required: (number | null)[];
  cells: LandscapeCell[];
  objective: LandscapeObjective;
  angularVelocity: Vec;
  aim: number;
  seed: number;
  elapsed: number;
};

export function buildLandscape(
  { result, aim, objective, angularVelocity, reboundBest }: LandscapeRequest,
  progress: (done: number, total: number) => void = () => {},
): Landscape {
  if (!Number.isFinite(aim) || Math.abs(aim) > 5)
    throw new Error("Landscape aim must be within ±5°.");
  const start = performance.now();
  const samples =
    objective === "clean" ? LANDSCAPE_SAMPLES : REBOUND_LANDSCAPE_SAMPLES;
  const config = { ...result.config, samples };
  const { distance, height } = config.shot;
  const hoopHeight = COURTS[config.league].height - WIRE;
  const probe = objective === "rebounds" ? reboundBest : undefined;
  const lowerAngle = Math.min(37, (probe?.angle ?? 38) - 1);
  const upperAngle = Math.max(69, (probe?.angle ?? 68) + 1);
  const angles = Array.from(
    { length: 21 },
    (_, i) => lowerAngle + (i * (upperAngle - lowerAngle)) / 20,
  );
  const targetAt = (angle: number) =>
    requiredSpeed(distance, height, angle, hoopHeight);
  const required = angles.map(targetAt);
  const min = Math.min(result.baseline.speed, probe?.speed ?? Infinity) - 0.24;
  const inBounds = required.filter(
    (speed) => Number.isFinite(speed) && speed <= 40,
  );
  const max = Math.min(
    40,
    Math.max(
      ...inBounds,
      targetAt(37),
      targetAt(69),
      result.best.speed,
      probe?.speed ?? 0,
    ) + 0.24,
  );
  const speeds = Array.from(
    { length: 25 },
    (_, i) => min + (i * (max - min)) / 24,
  );
  const seed = (config.seed ^ 0x4e3a186b) >>> 0;
  const noise = normals(config.samples, seed);
  const cells: LandscapeCell[] = [];
  for (const speed of speeds) {
    for (const angle of angles) {
      const shot = { ...config.shot, angle, speed, aim };
      if (objective === "clean") {
        cells.push(estimate(shot, config, noise));
      } else {
        const { strategy } = evaluateReboundStrategy(
          "rebound",
          shot,
          config,
          noise,
          { angularVelocity },
        );
        cells.push({
          angle,
          speed,
          aim,
          ...strategy.scoring,
          unresolved: strategy.counts.unresolved,
          upperProbability: strategy.upperProbability,
        });
      }
    }
    progress(cells.length, angles.length * speeds.length);
  }
  return {
    angles,
    speeds,
    required: required.map((speed) => (Number.isFinite(speed) ? speed : null)),
    cells,
    aim,
    objective,
    angularVelocity,
    seed,
    elapsed: performance.now() - start,
  };
}
