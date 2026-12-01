import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  BALL_RADIUS,
  COURTS,
  G,
  WIRE,
  minimumSpeed,
  type League,
  type Shot,
} from "../science/physics";
import { DEFAULT_REBOUNDS } from "../science/rebounds";
import { equations } from "../visualization/equations";
import MathFormula from "./MathFormula";
import { CorrelatedErrors, TargetGeometry } from "./ScienceFigures";
import "./science-guide.css";

const chapters = [
  {
    name: "Flight",
    title: "Flight under gravity",
    intro: "Follow the center of the ball from release to its first contact.",
  },
  {
    name: "Minimum speed",
    title: "Find the least launch speed",
    intro:
      "Fix the release position and ask how slowly the ball can leave your hand and still reach the hoop center.",
  },
  {
    name: "Clearance",
    title: "The whole ball must fit",
    intro:
      "A basketball has a radius, a rim has thickness, and the trajectory must clear both sides of the opening.",
  },
  {
    name: "Collisions",
    title: "How rebounds change a shot",
    intro:
      "At contact, the rigid-body solver updates the ball’s velocity and spin through an impulse.",
  },
  {
    name: "Uncertainty",
    title: "A release has room to vary",
    intro:
      "Turn one intended release into a distribution of possible outcomes.",
  },
  {
    name: "Verification",
    title: "What the computation establishes",
    intro:
      "Analytical results, numerical checks, and assumptions support different kinds of claims.",
  },
];

function Formula({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="equation-card">
      <span>{label}</span>
      {children}
    </div>
  );
}

export default function ScienceGuide({
  shot,
  league,
  validationError,
  onBack,
  onTryIdeal,
}: {
  shot: Shot;
  league: League;
  validationError: number;
  onBack: () => void;
  onTryIdeal: () => void;
}) {
  const [chapter, setChapter] = useState(0);
  const court = COURTS[league];
  const ideal = minimumSpeed(shot.distance, shot.height, court.height - WIRE);
  const current = chapters[chapter];

  return (
    <section className="science-guide science-manual">
      <aside className="science-index">
        <h2>
          The science
          <br />
          behind the arc
        </h2>
        <nav aria-label="Science chapters">
          {chapters.map((item, i) => (
            <button
              key={item.name}
              aria-current={i === chapter ? "step" : undefined}
              onClick={() => setChapter(i)}
            >
              {item.name}
              <ArrowRight size={13} />
            </button>
          ))}
        </nav>
        <button className="science-back" onClick={onBack}>
          <ArrowLeft size={14} /> Back to experiment
        </button>
      </aside>
      <article className="science-paper" aria-labelledby="science-title">
        <h1 id="science-title" tabIndex={-1}>
          {current.title}
        </h1>
        <p className="science-intro">{current.intro}</p>
        {chapter === 0 && (
          <>
            <p>
              ArcLab puts the hoop’s axis at x = z = 0, with y upward. The
              release starts at horizontal distance d and height h₀. The bearing
              b moves the starting point around the hoop and the aim offset φ
              rotates the horizontal velocity. A launch angle θ of 90° points
              vertically up.
            </p>
            <Formula label="Release position and velocity">
              <MathFormula
                tex={equations.coordinates}
                label="Initial position in world coordinates"
              />
              <MathFormula
                tex={equations.velocity}
                label="Initial velocity decomposed into x, y, and z components"
              />
            </Formula>
            <p>
              Horizontal velocity stays constant until contact. The vertical
              component starts at v₀ sin θ and decreases by {G.toFixed(2)} m/s
              each second. Here d(t) denotes signed displacement along the
              horizontal aiming axis.
            </p>
            <Formula label="Horizontal and vertical displacement over time">
              <MathFormula
                tex={equations.horizontal}
                label="Horizontal projectile motion"
              />
              <MathFormula
                tex={equations.vertical}
                label="Vertical projectile motion under gravity"
              />
            </Formula>
            <h2>Entry angle</h2>
            <p>
              At a descending crossing of the hoop plane at time t<sub>c</sub>,
              compare the downward velocity with the horizontal speed. The
              formula below applies to forward launches. The copper tangent in
              the figure shows the direction of motion at the target.
            </p>
            <Formula label="Angle below horizontal">
              <MathFormula
                tex={equations.entry}
                label="Entry angle below horizontal at the hoop plane"
              />
            </Formula>
            <TargetGeometry shot={shot} league={league} />
          </>
        )}
        {chapter === 1 && (
          <>
            <p>
              Set the aim offset to zero. Let Δh be the hoop plane height minus
              the release height. A forward trajectory reaches the hoop’s
              horizontal position after t<sub>d</sub>. Substituting that time
              into y(t) removes time from the problem.
            </p>
            <Formula label="Eliminate time and solve for speed">
              <MathFormula
                tex={equations.eliminateTime}
                label="Target time and height after substitution"
              />
              <MathFormula
                tex={equations.required}
                label="Required launch speed for a chosen angle"
              />
            </Formula>
            <p>
              Forward travel requires positive horizontal speed. The denominator
              also requires d tan θ &gt; Δh. As that inequality approaches
              equality from above, the required speed grows without bound. The
              required speed also grows without bound as the angle approaches
              90° for d &gt; 0.
            </p>
            <h2>Minimize the squared speed</h2>
            <p>
              Use u = tan θ and 1 / cos² θ = 1 + u². Differentiate the quotient
              with respect to u and set its numerator to zero.
            </p>
            <Formula label="Stationary point">
              <MathFormula
                tex={equations.tangentForm}
                label="Squared speed as a function of tangent"
              />
              <MathFormula
                tex={equations.optimality}
                label="Quadratic stationary-point condition"
              />
            </Formula>
            <p>
              The larger root satisfies du &gt; Δh. It is the only stationary
              point on that feasible forward branch, so the divergent endpoint
              behavior makes it the minimum. At that root the ball arrives
              descending. The calculation targets the center of the rim tube’s
              plane, {WIRE * 1000} mm below its top edge.
            </p>
            <Formula label="Closed-form solution">
              <MathFormula
                tex={equations.angle}
                label="Angle minimizing initial launch speed"
              />
              <MathFormula
                tex={equations.minimum}
                label="Minimum initial launch speed"
              />
            </Formula>
            <div className="science-calculation">
              <div>
                <small>Current geometry</small>
                <strong>
                  {shot.distance.toFixed(2)} m from hoop ·{" "}
                  {shot.height.toFixed(2)} m release
                </strong>
                <span>
                  {ideal.angle.toFixed(2)}° · {ideal.speed.toFixed(3)} m/s
                </span>
              </div>
              <button onClick={onTryIdeal}>
                Try this shot <ArrowRight size={14} />
              </button>
            </div>
            <p>
              A point-target optimum answers the speed question. Probability
              optimization weighs all possible perturbed releases and uses the
              full scoring rule. The two strategies can coincide.
            </p>
          </>
        )}
        {chapter === 2 && (
          <>
            <div className="science-facts">
              <div>
                <strong>{BALL_RADIUS.toFixed(3)} m</strong>
                <span>Ball radius</span>
              </div>
              <div>
                <strong>{court.inner.toFixed(4)} m</strong>
                <span>{league} inner rim radius</span>
              </div>
              <div>
                <strong>{court.height.toFixed(3)} m</strong>
                <span>Rim top edge</span>
              </div>
            </div>
            <p>
              At the downward center-plane crossing t<sub>c</sub>, the ball’s
              equator must fit inside the ring. For this {league} preset, the
              center offset must be less than{" "}
              {((court.inner - BALL_RADIUS) * 100).toFixed(2)} cm for a clean
              shot.
            </p>
            <Formula label="Necessary clearance at the rim plane">
              <MathFormula
                tex={equations.sphere}
                label="Necessary radial clearance for a sphere at the hoop center plane"
              />
            </Formula>
            <p>
              Above and below that plane, check the distance from the ball
              center to the rim tube’s centerline. That circle has radius R
              <sub>c</sub> = R<sub>inner</sub> + w and lies at height y
              <sub>c</sub>. Here r is the ball radius and w is the wire radius.
              Positive signed clearance s means the ball is outside the solid
              tube.
            </p>
            <Formula label="Sphere-to-rim clearance">
              <MathFormula
                tex={equations.rimClearance}
                label="Signed clearance to the toroidal rim"
              />
            </Formula>
            <p>
              The clean-shot classifier also checks the backboard box. It tests
              clearance continuously through full descending exit by bounding
              how far the ball can move in each interval. It subdivides close
              intervals until it certifies clearance or reaches the tolerance.
              An uncertified grazing path counts as a miss.
            </p>
            <p>
              A shallow path can cross the exact hoop center and still hit the
              tube before or after crossing. Change the angle in{" "}
              <strong>Flight</strong> to see this difference.
            </p>
            <h2>Scoring with collisions</h2>
            <p>
              The physical tracker waits for the ball to reach fully above the
              rim, cross down with its equator inside the opening, and exit
              below the tube. A prior floor contact disqualifies the shot. A
              confirmed basket receives one label. Backboard contact takes
              precedence if both the backboard and rim were contacted before the
              basket. Clean and rim-assisted baskets are the other two confirmed
              categories.
            </p>
          </>
        )}
        {chapter === 3 && (
          <>
            <p>
              ArcLab models the basketball as a thin spherical shell with mass m
              and moment of inertia I = ⅔mr². The rim is a torus, the backboard
              a rectangular solid, and the floor a plane. At impact, the unit
              normal n points away from the surface.
            </p>
            <Formula label="Normal impulse for an incoming contact">
              <MathFormula
                tex={equations.normalImpulse}
                label="Impulse determined by restitution and incoming normal velocity"
              />
            </Formula>
            <p>
              The coefficient of restitution e sets the rebound’s normal speed
              as a fraction of incoming normal speed. For gentle impacts the
              solver suppresses restitution to help the ball settle. Friction
              resists the slip velocity of the ball’s surface, which includes
              both center velocity and rotation.
            </p>
            <Formula label="Friction and changes in linear and angular velocity">
              <MathFormula
                tex={equations.angularImpulse}
                label="Friction cap, linear velocity increment, and angular impulse about the center"
              />
            </Formula>
            <p>
              Here J combines normal and tangential impulses. The lever arm r
              <sub>c</sub> runs from the ball center to the contact. A normal
              impulse passes through the center, while tangential impulse exerts
              a torque and changes the ball’s angular momentum. ArcLab
              integrates orientation using quaternions between contacts.
            </p>
            <table className="science-materials">
              <caption>Assumed contact coefficients</caption>
              <thead>
                <tr>
                  <th scope="col">Surface</th>
                  <th scope="col">Restitution</th>
                  <th scope="col">Friction</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(DEFAULT_REBOUNDS.materials).map(
                  ([surface, material]) => (
                    <tr key={surface}>
                      <th scope="row">{surface}</th>
                      <td>{material.restitution.toFixed(2)}</td>
                      <td>{material.friction.toFixed(2)}</td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
            <p>
              Spin changes the slip at impact. Airborne trajectories follow
              gravity with no aerodynamic spin force. The fixed obstacles
              exchange momentum with the ball, while friction and restitution
              dissipate kinetic energy.
            </p>
          </>
        )}
        {chapter === 4 && (
          <>
            <Formula label="Release parameters and their errors">
              <MathFormula
                tex={equations.error}
                label="Actual release equals intended release plus error"
              />
              <MathFormula
                tex={equations.normal}
                label="Illustrative zero-mean normal release errors"
              />
            </Formula>
            <p>
              The standard deviations σ describe variation in degrees for angle
              and aim, and in m/s for speed. The seed determines the
              pseudorandom sequence. The sampler uses the Box–Muller transform
              to produce independent standard normal variables Z₁, Z₂, and Z₃.
            </p>
            <p>
              Angle and speed share Z₁. Correlation ρ controls whether their
              errors tend to have the same or opposite sign. The square root
              preserves the speed variance. Horizontal aim uses its own
              independent draw.
            </p>
            <Formula label="Correlation transform and covariance matrix">
              <MathFormula
                tex={equations.correlation}
                label="Construction of correlated normal errors"
              />
              <MathFormula
                tex={equations.covariance}
                label="Covariance matrix for angle, speed, and aim"
              />
            </Formula>
            <CorrelatedErrors />
            <h2>From simulated trials to a probability</h2>
            <p>
              The normalized fraction of baskets estimates probability under the
              chosen model. A sampled angle outside the open range 0–90° or a
              nonpositive speed stays in the denominator as a failed attempt.
              This policy preserves the Gaussian draws and penalizes release
              strategies that frequently produce invalid attempts.
            </p>
            <Formula label="Clean-shot estimate">
              <MathFormula
                tex={equations.probability}
                label="Estimated clean-shot probability"
              />
            </Formula>
            <p>
              Search tries a bounded set of candidate releases. Using the same
              draws across candidates reduces comparison noise, and a separate
              seeded stream checks the selected strategy on fresh samples. The
              held-out score therefore follows a fixed selection made without
              seeing those draws. The strongest search estimate can be inflated
              by selection.
            </p>
            <p>
              Individual 95% Wilson intervals describe binomial sampling
              uncertainty. The clean comparison uses a paired approximate
              interval for the difference because the two strategies share
              release-error draws. Its normal approximation can be weak when
              very few pairs disagree. Sensitivity analysis changes the size of
              the errors and reevaluates the saved strategies.
            </p>
            <p>
              The probability landscape evaluates an angle–speed grid at one
              fixed horizontal aim. Each colored cell represents a sampled
              probability at that angle and speed. The full clean-shot search
              also varies aim, so a strategy may sit outside the displayed
              slice. Grid intervals are pointwise estimates from a separate
              stream from the held-out strategy comparison.
            </p>
            <h2>Rebound-inclusive outcomes</h2>
            <p>
              An experimental rebound calculation uses the physical tracker to
              count confirmed clean, rim-assisted, and backboard-assisted
              baskets. The lower endpoint counts only confirmed baskets. The
              upper endpoint assumes every unresolved attempt could have scored.
              Here k is the number of confirmed baskets, u is the number of
              unresolved attempts, and N is the trial count. Sampling confidence
              intervals address a separate source of uncertainty.
            </p>
            <Formula label="Bounds due to unresolved trials">
              <MathFormula
                tex={equations.reboundBounds}
                label="Confirmed and maximum possible sample rates"
              />
            </Formula>
            <p>
              The rebound search uses a smaller trial budget because each
              candidate requires contact simulation. It reevaluates the
              minimum-speed, clean-shot, and rebound strategies on common
              held-out draws. Confirmed basket rates have Wilson intervals.
              Paired differences use two intervals on the rates at which just
              one strategy scores, with a Bonferroni adjustment.
            </p>
          </>
        )}
        {chapter === 5 && (
          <>
            <h2>What runs during a simulation</h2>
            <p>
              Flight positions come from closed-form constant-acceleration
              equations. The clean classifier uses analytic plane crossings and
              conservative interval subdivision. The physical solver advances
              with fixed {DEFAULT_REBOUNDS.step.toFixed(6)} s outer steps (240
              Hz) and smaller intervals near contact. Distance to a solid and an
              upper bound on speed limit how far it can advance. The floor
              impact time follows a quadratic equation.
            </p>
            <p>
              Each free interval uses exact constant-acceleration motion and a
              rotation update. The solver applies impulses at contact, and
              positional correction separates the ball from the solid by
              micrometers. The animation samples recorded states at display
              time. Playback speed and rendering frame rate change only how
              those states are shown.
            </p>
            <p>
              The physical solver stops on floor settling, the{" "}
              {DEFAULT_REBOUNDS.maxTime} s simulation limit, or its contact
              iteration limit. Experiments can also stop once a basket is
              irrevocably classified or floor contact makes it impossible. A
              capped simulation before classification is unresolved. Nearly
              simultaneous or grazing contacts can change outcome with numerical
              tolerance or step size.
            </p>
            <p>
              The statistics worker skips drawing and storing trajectories. It
              keeps angular velocity for each contact impulse and can skip
              orientation updates because a sphere presents the same geometry in
              every orientation.
            </p>
            <h2>Independent checks</h2>
            <p>
              The project checks constant-gravity flight against an independent
              fourth-order Runge–Kutta (RK4) integrator. For the current
              release, the position difference at 1 s is{" "}
              <strong>{validationError.toExponential(2)} m</strong>. This is a
              free-flight check, separate from the contact solver. A
              golden-section search also checks the analytical minimum against
              numerical optimization of the target speed.
            </p>
            <p>
              Collision tests check energy changes, friction, rotation, and ball
              clearance. A selected backboard case compares 120 Hz and 480 Hz
              and measures the difference in impact time and position. That
              refinement test checks one contact sequence. Grazing shots with
              several contacts may be more sensitive.
            </p>
            <h2>Four sources of variation and uncertainty</h2>
            <dl className="science-uncertainty">
              <div>
                <dt>Release variability</dt>
                <dd>
                  The assumed scatter in angle, speed, and aim for each trial.
                </dd>
              </div>
              <div>
                <dt>Monte Carlo sampling</dt>
                <dd>
                  Estimates fluctuate with finite samples even when all model
                  assumptions stay fixed.
                </dd>
              </div>
              <div>
                <dt>Numerical error</dt>
                <dd>
                  Floating-point precision, contact tolerances, finite steps,
                  and termination can affect simulated outcomes.
                </dd>
              </div>
              <div>
                <dt>Physical model assumptions</dt>
                <dd>
                  Real releases and collision properties depend on the player,
                  equipment, and environment. These inputs are illustrative and
                  uncalibrated.
                </dd>
              </div>
            </dl>
            <p>
              The model omits air drag, aerodynamic spin forces, deformation,
              net forces, and contact with hoop supports. The laboratory reports
              theoretical and simulated results under explicit assumptions.
              Empirical prediction would require measured release distributions
              and physical calibration.
            </p>
          </>
        )}
        <div className="paper-footer">
          <span>{current.name}</span>
          <button
            onClick={() => {
              if (chapter === chapters.length - 1) onBack();
              else {
                setChapter(chapter + 1);
                document.getElementById("science-title")?.focus();
              }
            }}
          >
            {chapter < chapters.length - 1
              ? "Next chapter"
              : "Try the experiment"}{" "}
            <ArrowRight size={14} />
          </button>
        </div>
        <details className="science-limitations">
          <summary>Court geometry sources</summary>
          <ul>
            <li>
              <a
                href="https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2024-official-basketball-rules-and-basketball-equipment.pdf"
                target="_blank"
                rel="noreferrer"
              >
                FIBA 2024 equipment rules
              </a>
            </li>
            <li>
              <a
                href="https://official.nba.com/rule-no-1-court-dimensions-equipment"
                target="_blank"
                rel="noreferrer"
              >
                NBA court and equipment
              </a>
            </li>
          </ul>
        </details>
      </article>
    </section>
  );
}
