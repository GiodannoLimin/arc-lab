import { test } from "node:test";
import assert from "node:assert/strict";
import { at, cleanShot, firstContact, requiredSpeed } from "../science/physics";
import { normals, perturb } from "../science/statistics";
import { firstFlightMetrics, trajectoryEnsemble } from "./ensemble";

const base = {
  angle: 52,
  speed: requiredSpeed(6.75, 2, 52),
  height: 2,
  distance: 6.75,
  bearing: 0,
  aim: 0,
};
const errors = { angle: 1.5, speed: 0.12, aim: 0.6, correlation: -0.7 };

test("rendered ensembles are an unfiltered prefix of the same seeded release model", () => {
  const ensemble = trajectoryEnsemble(base, errors, "FIBA", 123, 72);
  const stream = normals(72, 123);
  assert.deepEqual(
    ensemble.slice(0, 12),
    trajectoryEnsemble(base, errors, "FIBA", 123, 12),
  );
  for (const [index, path] of ensemble.entries()) {
    const sample = perturb(base, errors, stream, index);
    assert.deepEqual(path.shot, sample);
    assert.equal(path.success, cleanShot(sample, "FIBA"));
    const end = at(sample, firstContact(sample, "FIBA").time);
    const [x, y, z] = path.points.at(-1)!;
    assert.ok(Math.hypot(x - end.x, y - end.y, z - end.z) < 1e-12);
  }
  assert.ok(ensemble.some((path) => path.success));
  assert.ok(ensemble.some((path) => !path.success));
});

test("zero uncertainty collapses the ensemble and invalid releases retain their sample slots", () => {
  const exact = { angle: 0, speed: 0, aim: 0, correlation: 0 };
  const collapsed = trajectoryEnsemble(base, exact, "NBA", 42, 12);
  assert.ok(
    collapsed.every(
      (path) =>
        path.shot.angle === base.angle && path.shot.speed === base.speed,
    ),
  );
  const invalid = trajectoryEnsemble(
    { ...base, angle: 0 },
    exact,
    "NBA",
    42,
    12,
  );
  assert.ok(
    invalid.every(
      (path) => !path.valid && !path.success && path.points.length === 0,
    ),
  );
});

test("first-flight readout stops at contact and entry exists only for a prior descending plane crossing", () => {
  const end = firstContact(base, "FIBA").time;
  const flight = firstFlightMetrics(base, "FIBA", end);
  assert.equal(flight.time, end);
  assert.ok(Math.abs(flight.apex - 4.46) < 0.01);
  assert.ok(Math.abs(flight.entry! - 44.2) < 0.1);
  assert.equal(firstFlightMetrics(base, "FIBA", 0.1).entry, null);
});
