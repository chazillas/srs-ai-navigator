import type { RefObject } from "react";
import { SIMULATION_HORIZON_DAYS, type SimulationResult } from "@/lib/hospital-sim";
import { formatHumanValue } from "@/lib/metric-language";
import "./IntakeSlip.css";

type Props = {
  phase: "surface" | "materialize" | "resolve";
  baseline: SimulationResult;
  simulation: SimulationResult;
  focusTarget: RefObject<HTMLHeadingElement | null>;
  onAdvance: () => void;
};

function waitLabel(hours: number) {
  return formatHumanValue("stage-average-wait", hours, "long");
}

export function IntakeSlip({ phase, baseline, simulation, focusTarget, onAdvance }: Props) {
  const connected = phase !== "surface";
  const applied = phase === "resolve";
  const before = baseline.stageResults.access;
  const after = simulation.stageResults.access;
  const constraint = simulation.stageResults[simulation.constraint].name;
  const previousConstraint = baseline.stageResults[baseline.constraint].name;
  const gain = simulation.completed - baseline.completed;

  return (
    <article className="intake-slip" aria-labelledby="intake-question">
      <header className="slip-header">
        <div className="slip-byline">
          <span>Patient intake slip</span>
          <strong>{applied ? "Applied" : connected ? "Preview" : "Baseline"}</strong>
        </div>
        <h1 ref={applied ? undefined : focusTarget} tabIndex={-1} id="intake-question">
          How many times should one patient have to tell their story?
        </h1>
      </header>

      <ol className="slip-desks" data-connected={connected} aria-label="Patient's intake details">
        {["Parking", "Registration", "Intake"].map((desk, index) => (
          <li key={desk}>
            <span className="slip-dot" aria-hidden="true" />
            <strong>{desk}</strong>
            <span className="slip-entry"><span aria-hidden="true">· </span>{connected && index > 0 ? "Details received" : "arrival details"}</span>
          </li>
        ))}
      </ol>

      {connected && <p className="slip-explanation">The digital front door carries identity, scheduling and prerequisites from one desk to the next.</p>}

      {applied ? (
        <section className="slip-result" aria-labelledby="intake-result">
          <h2 id="intake-result" ref={focusTarget} tabIndex={-1}>{SIMULATION_HORIZON_DAYS}-day result</h2>
          <div className="slip-outcome">
            <p>Average intake wait <span className="slip-place">{before.shortName}</span></p>
            <strong>{waitLabel(before.averageWaitHours)} → {waitLabel(after.averageWaitHours)}</strong>
          </div>
          <div className="slip-outcome">
            <p>Completed hospital journeys</p>
            <strong>{baseline.completed} → {simulation.completed}</strong> <span>of {simulation.episodes} in {SIMULATION_HORIZON_DAYS} days</span>
            <b className="slip-gain">{Math.abs(gain)} {gain < 0 ? "fewer" : "more"} {Math.abs(gain) === 1 ? "journey" : "journeys"}</b>
          </div>
          <p className="slip-queue">Peak intake queue · <strong>{before.peakQueue} → {after.peakQueue} patients</strong></p>
          <p className="slip-constraint">
            <strong>Still waiting at {constraint.toLowerCase()}.</strong>{" "}
            {simulation.constraint === "diagnosis" && "Getting patients through intake sooner sends more people to scans and results. "}
            {baseline.constraint === simulation.constraint
              ? `${constraint} limited completions before the change and still does.`
              : `${previousConstraint} limited completions before the change. ${constraint} limits them now.`}
          </p>
        </section>
      ) : (
        <div className="slip-baseline">
          <p>Average wait to get in · <strong>{waitLabel(before.averageWaitHours)}</strong></p>
          <small>Peak intake queue · {before.peakQueue} patients</small>
        </div>
      )}

      <button type="button" data-testid="story-next" className={applied ? "slip-continue" : "slip-advance"} onClick={onAdvance}>
        {applied ? `Explore ${constraint.toLowerCase()}` : connected ? `See the ${SIMULATION_HORIZON_DAYS}-day result` : "Carry intake details forward"}
        <span aria-hidden="true">→</span>
      </button>
    </article>
  );
}
