import { useRef, useState } from "react";
import { HospitalCutaway } from "./HospitalCutaway";
import { simulateHospital, SIMULATION_HORIZON_DAYS as days, type StageId } from "@/lib/hospital-sim";
import { HOSPITAL_STORYBOARD, hospitalStoryMetricValue } from "@/lib/hospital-storyboard";
import "./DigitalIntake.css";

const names = ["Digital intake", "Clinical diagnosis", "Precision planning", "Robotics", "Longitudinal care", "Task automation"];
const questions = [
  "If fewer patients wait at intake, how many more finish their hospital journey?",
  "If patients get answers sooner, how many more finish their hospital journey?",
  "If fewer patients wait for surgery, do more finish their hospital journey?",
  "If the operating rooms complete more surgeries, do more patients finish their journey?",
  "If follow-up starts sooner, how many more patients finish their journey?",
  "If staff make fewer handoffs, what still limits hospital flow?",
];
const departments: Record<StageId | "automation", string> = {
  access: "Intake", diagnosis: "Diagnostics", readiness: "Surgical readiness", precision: "Precision planning",
  robotics: "Operating rooms", longitudinal: "Discharge and follow-up", care: "Recovery", automation: "Administrative handoffs",
};
const runs = [simulateHospital([]), ...HOSPITAL_STORYBOARD.map((_, i) =>
  simulateHospital(HOSPITAL_STORYBOARD.slice(0, i + 1).map(cycle => cycle.lever)))];

function finishedChange(delta: number) {
  if (!delta) return "The same number of journeys finished.";
  const number = Math.abs(delta) === 3 ? "Three" : Math.abs(delta);
  return `${number} ${delta > 0 ? "more" : "fewer"} journeys finished.`;
}

export function DigitalIntake() {
  const [position, setPosition] = useState({ cycleIndex: 0, step: 0 });
  const { cycleIndex, step } = position;
  const heading = useRef<HTMLHeadingElement>(null);
  const first = cycleIndex === 0;
  const last = cycleIndex === HOSPITAL_STORYBOARD.length - 1;
  const cycle = HOSPITAL_STORYBOARD[cycleIndex];
  const name = names[cycleIndex];
  const before = runs[cycleIndex];
  const after = runs[cycleIndex + 1];
  const applied = step >= 2;
  const located = step === 3;
  const simulation = applied ? after : before;
  const pressure = located ? cycle.nextPressure : cycle.pressure;
  const focus = pressure.stage ?? simulation.constraint;
  const pose = pressure.kind === "operating-friction" ? "automation" : focus;
  const department = departments[pose];
  const nextDepartment = cycle.nextPressure.kind === "operating-friction" ? departments.automation : departments[cycle.nextPressure.stage ?? after.constraint];
  const metric = cycle.resolution.metric;
  const localValue = (run: typeof before) => {
    if (first) return run.stageResults.access.peakQueue;
    const value = hospitalStoryMetricValue(metric, run);
    return metric.measure === "stage-average-wait" ? value.toFixed(1) : value;
  };
  const measures = [
    { label: first ? "Peak patients waiting at intake" : metric.label, before: localValue(before), after: localValue(after),
      unit: metric.measure === "stage-average-wait" && !first ? "hours" : undefined },
    { label: `Journeys completed in ${days} days`, before: before.completed, after: after.completed, unit: `of ${before.episodes}` },
  ];
  const delta = after.completed - before.completed;
  const localFindings = ["The intake queue fell.", "Patients waited less for answers.", "Fewer patients waited for surgery.",
    "More surgeries finished.", "The wait for follow-up fell.", "Staff made fewer handoffs."];
  const resultTitle = `${localFindings[cycleIndex]} ${finishedChange(delta)}`;
  const constraintName = departments[after.constraint];
  const locatedTitle = pose === "automation" ? "Administrative handoffs still take staff time."
    : after.constraint === "diagnosis" && before.constraint === "diagnosis" ? "Diagnostics remains the hospital bottleneck."
    : after.constraint === "robotics" ? "Operating room capacity now limits hospital flow."
    : after.constraint === "longitudinal" ? "Discharge and follow-up now limit hospital flow."
    : `${constraintName} now limits hospital flow.`;
  const title = located ? locatedTitle : step === 2 ? resultTitle : step === 1 ? `Preview ${name.toLowerCase()}` : "Patients are waiting at intake.";
  const action = step === 0 ? "Preview digital intake" : step === 1 ? `Apply ${name.toLowerCase()}` :
    step === 2 ? `Locate ${nextDepartment.toLowerCase()}` : last ? "Replay the hospital journey" : `Preview ${names[cycleIndex + 1].toLowerCase()}`;
  function move(cycleIndex: number, step: number) {
    setPosition({ cycleIndex, step });
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }
  function advance() {
    if (!located) move(cycleIndex, step + 1);
    else if (last) move(0, 0);
    else move(cycleIndex + 1, 1);
  }
  const nextQueue = after.stageResults[focus].peakQueue;
  const priorQueue = before.stageResults[focus].peakQueue;
  return <section className="intake-lab" data-cycle={cycleIndex + 1} data-moment={["opening", "preview", "result", first ? "diagnostics" : "located"][step]}>
    <header className="intake-mast"><p>Hospital lab <span>/</span> {name}{!first && <span className="intake-cycle"> {cycleIndex + 1} of {names.length}</span>}</p>
      <h1>{questions[cycleIndex]}</h1>
    </header>
    <div className="intake-layout">
      <article className="intake-reading">
        <h2 tabIndex={-1} ref={heading}>{title}</h2>
        {step === 1 && <p>{cycle.intervention.detail}</p>}
        {located && (pose === "automation"
          ? <p>Staff still make <b>{after.administrativeTouches} handoffs per patient</b>. This is operational friction across departments. {constraintName} is the hospital bottleneck.</p>
          : <p>Its peak queue {nextQueue > priorQueue ? "grew" : "fell"} from <b>{priorQueue}</b> to <b>{nextQueue}</b> patients.</p>)}
        {last && located && <p>With all six interventions, <b>{after.completed} of {after.episodes}</b> journeys finished in {days} days, up from {runs[0].completed} at the start. The next decision is whether to add staffed recovery capacity.</p>}
        <table aria-label={`${name} evidence`}>
          <caption>{applied ? `${name} comparison` : `Before ${name.toLowerCase()}`}</caption>
          <thead><tr><th scope="col">Measure</th><th scope="col">Before</th>{applied && <th scope="col">After</th>}</tr></thead>
          <tbody>{measures.map(m => <tr key={m.label}><th scope="row">{m.label}</th>
            <td>{m.before}{m.unit && <small>{m.unit}</small>}</td>
            {applied && <td>{m.after}{m.unit && <small>{m.unit}</small>}</td>}</tr>)}</tbody>
        </table>
        <p className="intake-note">One {days}-day trace of {before.episodes} synthetic patient journeys.{!first && " Earlier interventions stay active."}</p>
        <button className="intake-action" onClick={advance}>{action} <span aria-hidden="true">→</span></button>
        {located && first && <a className="intake-replay intake-secondary" href="#case" onClick={e => {e.preventDefault(); move(0, 0);}}>Replay digital intake</a>}
        <details className="intake-details" key={cycleIndex}><summary>Supporting evidence</summary>
          {first && <p>Average wait at intake before digital intake was {before.stageResults.access.averageWaitHours.toFixed(1)} hours.{applied && ` After digital intake it was ${after.stageResults.access.averageWaitHours.toFixed(1)} hours.`}</p>}
          <p>Peak queue counts patients waiting at the same time. Completed journeys count patients who finished every stage within {days} days.</p>
          {!first && <p>Hospital bottleneck before this intervention: {departments[before.constraint]}.{applied && ` After: ${constraintName}.`}</p>}
        </details>
      </article>
      <figure className="intake-map"><figcaption>Hospital cutaway <strong>{department}</strong></figcaption>
        <HospitalCutaway simulation={simulation} activeLevers={simulation.activeLevers} focusStage={focus} departmentPose={pose}
          dashboardStage={focus} focusLabel={department} departmentMarker={department} painPoints={[]} showHeader={false}
          title={`Hospital cutaway focused on ${department}`} />
      </figure>
    </div>
  </section>;
}
