import {
  BALL_RADIUS,
  COURTS,
  WIRE,
  cleanShot,
  requiredSpeed,
  type Shot,
  type Vec,
} from "./physics";
import {
  DEFAULT_REBOUNDS,
  classifyRebound,
  type Options,
  type Outcome,
} from "./rebounds";
import {
  normals,
  perturb,
  wilson,
  type Config,
  type Estimate,
  type Result,
} from "./statistics";
import { MAX_LAUNCH_SPEED } from "./spin";

export type ReboundExperimentRequest = {
  clean: Result;
  searchSamples: number;
  validationSamples: number;
  angularVelocity?: Vec;
};

export type OutcomeCounts = {
  swish: number;
  rim: number;
  backboard: number;
  miss: number;
  unresolved: number;
  invalid: number;
};

export type StrategyId = "minimum" | "clean" | "rebound";
export type ReboundStrategy = {
  id: StrategyId;
  shot: Shot;
  clean: Estimate;
  /** Wilson interval for the probability of a confirmed basket. */
  scoring: Estimate;
  counts: OutcomeCounts;
  /** Upper sample endpoint obtained if all unresolved attempts scored. */
  upperProbability: number;
};

export type StrategyDifference = {
  from: StrategyId;
  to: StrategyId;
  value: number;
  lo: number;
  hi: number;
  lowerProbability: number;
  upperProbability: number;
};

export type ReboundExperimentResult = {
  config: Config;
  angularVelocity: Vec;
  physicalOptions: Options;
  searchSamples: number;
  validationSamples: number;
  searchSeed: number;
  validationSeed: number;
  searchCandidates: number;
  elapsed: number;
  shots: number;
  strategies: ReboundStrategy[];
  differences: StrategyDifference[];
};

type Phase = "search" | "validation";
type Progress = (done: number, total: number, phase: Phase) => void;

const outcomeKey: Record<Outcome, keyof OutcomeCounts> = {
  "Clean swish": "swish",
  "Rim-assisted": "rim",
  "Backboard-assisted": "backboard",
  Miss: "miss",
  Unresolved: "unresolved",
};

export function admissibleRelease(s: Shot): boolean {
  return (
    Number.isFinite(s.angle) &&
    s.angle > 0 &&
    s.angle < 90 &&
    Number.isFinite(s.speed) &&
    s.speed > 0 &&
    Number.isFinite(s.aim) &&
    Number.isFinite(s.bearing) &&
    Number.isFinite(s.height) &&
    s.height >= BALL_RADIUS &&
    Number.isFinite(s.distance) &&
    s.distance > 0
  );
}

function isBasket(outcome: keyof OutcomeCounts): boolean {
  return outcome === "swish" || outcome === "rim" || outcome === "backboard";
}

function classify(
  actual: Shot,
  c: Config,
  options: Partial<Options>,
): keyof OutcomeCounts {
  return admissibleRelease(actual)
    ? outcomeKey[classifyRebound(actual, c.league, options)]
    : "invalid";
}

export function evaluateReboundStrategy(
  id: StrategyId,
  shot: Shot,
  config: Config,
  noise: Float64Array,
  options: Partial<Options> = {},
  onTrial: (done: number) => void = () => {},
) {
  const n = noise.length / 3;
  if (!Number.isInteger(n) || n === 0)
    throw new Error("Expected a nonempty sample of normal triples.");
  const counts: OutcomeCounts = {
    swish: 0,
    rim: 0,
    backboard: 0,
    miss: 0,
    unresolved: 0,
    invalid: 0,
  };
  const confirmed = new Uint8Array(n);
  let cleanHits = 0;
  for (let i = 0; i < n; i++) {
    const actual = perturb(shot, config.errors, noise, i);
    const outcome = classify(actual, config, options);
    counts[outcome]++;
    confirmed[i] = Number(isBasket(outcome));
    if (outcome !== "invalid" && cleanShot(actual, config.league)) cleanHits++;
    onTrial(i + 1);
  }
  const hits = counts.swish + counts.rim + counts.backboard;
  const strategy: ReboundStrategy = {
    id,
    shot,
    counts,
    scoring: wilson(hits, n),
    clean: wilson(cleanHits, n),
    upperProbability: (hits + counts.unresolved) / n,
  };
  return { strategy, confirmed };
}

function comparePaired(
  from: ReturnType<typeof evaluateReboundStrategy>,
  to: ReturnType<typeof evaluateReboundStrategy>,
): StrategyDifference {
  const n = from.confirmed.length;
  let gains = 0;
  let losses = 0;
  for (let i = 0; i < n; i++) {
    const diff = to.confirmed[i] - from.confirmed[i];
    if (diff > 0) gains++;
    if (diff < 0) losses++;
  }
  // Two marginal intervals combined by Bonferroni. Conservative relative to
  // subtracting their endpoints without the multiplicity adjustment.
  const criticalValue = 2.241402727604947; // Two-sided 97.5% nominal coverage.
  const gain = wilson(gains, n, criticalValue);
  const loss = wilson(losses, n, criticalValue);
  const value = (gains - losses) / n;
  return {
    from: from.strategy.id,
    to: to.strategy.id,
    value,
    lo: gain.lo - loss.hi,
    hi: gain.hi - loss.lo,
    lowerProbability: value - from.strategy.counts.unresolved / n,
    upperProbability: value + to.strategy.counts.unresolved / n,
  };
}

function candidate(
  geometry: Shot,
  angle: number,
  speed: number,
  aim: number,
): Shot {
  return { ...geometry, angle, speed, aim };
}

function admissibleIntention(s: Shot): boolean {
  return admissibleRelease(s) && s.speed <= MAX_LAUNCH_SPEED;
}

export function reboundExperiment(
  request: ReboundExperimentRequest,
  progress: Progress = () => {},
): ReboundExperimentResult {
  const start = performance.now();
  const { clean, searchSamples, validationSamples } = request;
  const config = clean.config;
  const angularVelocity = request.angularVelocity ?? { x: 0, y: 0, z: 0 };
  if (
    !Number.isInteger(searchSamples) ||
    searchSamples < 64 ||
    searchSamples > 512 ||
    !Number.isInteger(validationSamples) ||
    validationSamples < 256 ||
    validationSamples > 2048
  )
    throw new Error(
      "Use 64–512 search draws and 256–2,048 held-out draws per strategy.",
    );
  if (
    !Object.hasOwn(COURTS, config.league) ||
    !Number.isInteger(config.seed) ||
    config.seed < 0 ||
    config.seed > 0xffffffff ||
    ![config.errors.angle, config.errors.speed, config.errors.aim].every(
      (value) => Number.isFinite(value) && value >= 0,
    ) ||
    !Number.isFinite(config.errors.correlation) ||
    Math.abs(config.errors.correlation) > 1 ||
    ![angularVelocity.x, angularVelocity.y, angularVelocity.z].every(
      Number.isFinite,
    )
  )
    throw new Error("Invalid rebound experiment configuration.");

  const physicalOptions = { ...DEFAULT_REBOUNDS, angularVelocity };
  const { baseline, best } = clean;
  const minimum = candidate(
    config.shot,
    baseline.angle,
    baseline.speed,
    baseline.aim,
  );
  const cleanBest = candidate(config.shot, best.angle, best.speed, best.aim);
  if (!admissibleIntention(minimum) || !admissibleIntention(cleanBest))
    throw new Error("Saved strategy has an invalid intended release.");
  const searchSeed = (config.seed ^ 0x85ebca6b) >>> 0;
  const validationSeed = (config.seed ^ 0xc2b2ae35) >>> 0;
  const searchNoise = normals(searchSamples, searchSeed);
  const validationNoise = normals(validationSamples, validationSeed);
  const centeredHeight = COURTS[config.league].height - WIRE;
  const coarse: Shot[] = [minimum, cleanBest];
  for (let angle = 34; angle <= 74; angle += 5) {
    const center = requiredSpeed(
      config.shot.distance,
      config.shot.height,
      angle,
      centeredHeight,
    );
    for (const offset of [-0.24, 0, 0.24, 0.48, 0.72])
      for (const aim of [-0.5, 0, 0.5]) {
        const s = candidate(config.shot, angle, center + offset, aim);
        if (admissibleIntention(s)) coarse.push(s);
      }
  }

  // At normal ArcLab geometry all 26 local refinements are admissible.
  let total = (coarse.length + 26) * searchSamples + 3 * validationSamples;
  let done = 0;
  let searchCandidates = 0;
  let selected = minimum;
  let selectedHits = -1;
  const search = (s: Shot) => {
    let hits = 0;
    for (let i = 0; i < searchSamples; i++) {
      const actual = perturb(s, config.errors, searchNoise, i);
      if (isBasket(classify(actual, config, physicalOptions))) hits++;
    }
    done += searchSamples;
    searchCandidates++;
    // Ties preserve earlier candidates, starting with minimum speed.
    if (hits > selectedHits) {
      selected = s;
      selectedHits = hits;
    }
    progress(done, total, "search");
  };
  progress(0, total, "search");
  for (const s of coarse) search(s);
  const center = selected;
  const refined: Shot[] = [];
  for (const da of [-1.5, 0, 1.5])
    for (const dv of [-0.08, 0, 0.08])
      for (const dd of [-0.2, 0, 0.2]) {
        if (da === 0 && dv === 0 && dd === 0) continue;
        const s = candidate(
          config.shot,
          center.angle + da,
          center.speed + dv,
          center.aim + dd,
        );
        if (admissibleIntention(s)) refined.push(s);
      }
  total -= (26 - refined.length) * searchSamples;
  for (const s of refined) search(s);

  // All three strategies use the same held-out perturbations. No held-out trial
  // participates in selection, including the clean-shot search from the first run.
  const validate = (id: StrategyId, shot: Shot) => {
    const evaluation = evaluateReboundStrategy(
      id,
      shot,
      config,
      validationNoise,
      physicalOptions,
      (i) => {
        if (i % 32 === 0 || i === validationSamples)
          progress(done + i, total, "validation");
      },
    );
    done += validationSamples;
    return evaluation;
  };
  progress(done, total, "validation");
  const a = validate("minimum", minimum);
  const b = validate("clean", cleanBest);
  const c = validate("rebound", selected);
  return {
    config,
    angularVelocity,
    physicalOptions,
    searchSamples,
    validationSamples,
    searchSeed,
    validationSeed,
    searchCandidates,
    elapsed: performance.now() - start,
    shots: done,
    strategies: [a.strategy, b.strategy, c.strategy],
    differences: [
      comparePaired(a, b),
      comparePaired(a, c),
      comparePaired(b, c),
    ],
  };
}
