import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanShot, requiredSpeed, type Shot } from "./physics";
import { classifyRebound, simulateRebounds } from "./rebounds";
import {
  evaluateReboundStrategy,
  reboundExperiment,
  type ReboundExperimentResult,
} from "./reboundExperiment";
import {
  experiment,
  normals,
  perturb,
  wilson,
  type Config,
} from "./statistics";

const base: Shot = {
  angle: 52,
  speed: requiredSpeed(6.75, 2, 52),
  height: 2,
  distance: 6.75,
  bearing: 0,
  aim: 0,
};
const config: Config = {
  shot: base,
  league: "FIBA",
  seed: 42,
  samples: 10000,
  errors: { angle: 1.5, speed: 0.12, aim: 0.6, correlation: 0 },
};

test("score-only solver matches physics playback across seeded releases, spin, and basket types", () => {
  const noise = normals(60, 51);
  const cases = [
    base,
    { ...base, angle: 35, speed: 9.5 },
    { ...base, angle: 35, speed: 9.6 },
    { ...base, angle: 30, speed: 12 },
    ...Array.from({ length: 60 }, (_, i) =>
      perturb(base, config.errors, noise, i),
    ),
  ];
  for (const league of ["FIBA", "NBA"] as const) {
    for (const angularVelocity of [
      { x: 0, y: 0, z: 0 },
      { x: 4, y: 11, z: 6 },
    ]) {
      for (const shot of cases) {
        const settings = { angularVelocity };
        assert.equal(
          classifyRebound(shot, league, settings),
          simulateRebounds(shot, league, settings).outcome,
        );
      }
    }
  }
});

test("unresolved before scoring is distinct from a known miss after floor contact", () => {
  assert.equal(classifyRebound(base, "FIBA", { maxTime: 0.1 }), "Unresolved");
  const drop = { ...base, speed: 0 };
  const truncated = simulateRebounds(drop, "FIBA", { maxTime: 0.65 });
  assert.equal(truncated.limited, true);
  assert.ok(truncated.contacts.some((c) => c.surface === "floor"));
  assert.equal(truncated.outcome, "Miss");
  assert.equal(classifyRebound(drop, "FIBA", { maxTime: 0.65 }), "Miss");
});

test("analytical within-step apex supplies the physical maximum height", () => {
  const speed = 7.137;
  const shot = { ...base, angle: 90, speed };
  const replay = simulateRebounds(shot, "FIBA");
  assert.ok(
    Math.abs(replay.maxHeight - (base.height + speed ** 2 / (2 * 9.81))) <
      1e-10,
  );
});

test("count each rim and board basket once and retain invalid and unresolved attempts in the denominator", () => {
  const intended = { ...base, angle: 35, speed: 9.5 };
  const c = {
    ...config,
    errors: { angle: 0, speed: 0.1, aim: 0, correlation: 0 },
  };
  const noise = new Float64Array([0, 0, 0, 0, 1, 0, 0, -200, 0]);
  const evaluated = evaluateReboundStrategy(
    "rebound",
    intended,
    c,
    noise,
  ).strategy;
  assert.deepEqual(evaluated.counts, {
    swish: 0,
    rim: 1,
    backboard: 1,
    miss: 0,
    invalid: 1,
    unresolved: 0,
  });
  assert.deepEqual(evaluated.scoring, wilson(2, 3));
  assert.equal(evaluated.clean.p, 0);
  assert.equal(evaluated.upperProbability, 2 / 3);
  const short = evaluateReboundStrategy("rebound", intended, c, noise, {
    maxTime: 0.1,
  }).strategy;
  assert.equal(short.counts.unresolved, 2);
  assert.equal(short.counts.invalid, 1);
  assert.deepEqual(short.scoring, wilson(0, 3));
  assert.equal(short.upperProbability, 2 / 3);
});

test("rebound search is reproducible and final strategies are evaluated on the same independent stream", () => {
  const clean = experiment(config);
  const request = { clean, searchSamples: 64, validationSamples: 256 };
  const progress: [number, number, string][] = [];
  const first = reboundExperiment(request, (done, total, phase) =>
    progress.push([done, total, phase]),
  );
  const stable = ({ elapsed: _elapsed, ...result }: ReboundExperimentResult) =>
    result;
  assert.deepEqual(stable(first), stable(reboundExperiment(request)));
  assert.notEqual(first.searchSeed, first.validationSeed);
  assert.notEqual(first.validationSeed, config.seed);
  assert.notEqual(first.validationSeed, (config.seed ^ 0x9e3779b9) >>> 0);
  assert.equal(first.searchCandidates, 163);
  assert.equal(first.shots, 163 * 64 + 3 * 256);
  assert.deepEqual(progress[0], [0, first.shots, "search"]);
  assert.deepEqual(progress.at(-1), [first.shots, first.shots, "validation"]);
  for (let i = 1; i < progress.length; i++)
    assert.ok(progress[i][0] >= progress[i - 1][0]);
  const holdout = normals(request.validationSamples, first.validationSeed);
  const keys = {
    "Clean swish": "swish",
    "Rim-assisted": "rim",
    "Backboard-assisted": "backboard",
    Miss: "miss",
    Unresolved: "unresolved",
  } as const;
  for (const strategy of first.strategies) {
    const counts = {
      swish: 0,
      rim: 0,
      backboard: 0,
      miss: 0,
      unresolved: 0,
      invalid: 0,
    };
    let cleanHits = 0;
    for (let i = 0; i < request.validationSamples; i++) {
      const shot = perturb(strategy.shot, config.errors, holdout, i);
      counts[keys[classifyRebound(shot, config.league)]]++;
      cleanHits += Number(cleanShot(shot, config.league));
    }
    assert.deepEqual(strategy.counts, counts);
    assert.equal(
      Object.values(counts).reduce((sum, n) => sum + n, 0),
      request.validationSamples,
    );
    assert.equal(strategy.clean.hits, cleanHits);
  }
  for (const d of first.differences) {
    const from = first.strategies.find((strategy) => strategy.id === d.from)!;
    const to = first.strategies.find((strategy) => strategy.id === d.to)!;
    assert.ok(Math.abs(d.value - (to.scoring.p - from.scoring.p)) < 1e-15);
    assert.ok(d.lo <= d.value && d.value <= d.hi);
    assert.ok(d.lowerProbability <= d.value && d.value <= d.upperProbability);
  }
  assert.throws(() => reboundExperiment({ ...request, searchSamples: 63 }));
});

test("zero uncertainty preserves identical outcomes and search ties retain minimum speed if it scores", () => {
  const clean = experiment({
    ...config,
    errors: { angle: 0, speed: 0, aim: 0, correlation: 0 },
  });
  const r = reboundExperiment({
    clean,
    searchSamples: 64,
    validationSamples: 256,
  });
  assert.deepEqual(r.strategies[0].shot, r.strategies[2].shot);
  assert.equal(r.strategies[0].scoring.p, 1);
  assert.deepEqual(r.strategies[0].counts, r.strategies[2].counts);
  assert.ok(r.differences.every((d) => d.value === 0 && d.lo < 0 && d.hi > 0));
});

test("near an asymptote the search excludes intended speeds beyond the supported limit", () => {
  const shot = { ...base, distance: 3, height: 1.02 };
  assert.ok(requiredSpeed(shot.distance, shot.height, 34) > 40);
  const clean = experiment({ ...config, shot });
  const result = reboundExperiment({
    clean,
    searchSamples: 64,
    validationSamples: 256,
  });
  assert.equal(result.searchCandidates, 163 - 15);
  assert.ok(result.strategies.every((strategy) => strategy.shot.speed <= 40));
  assert.equal(result.shots, result.searchCandidates * 64 + 3 * 256);
});
