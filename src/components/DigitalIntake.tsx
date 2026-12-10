import { useRef, useState } from "react";
import { HospitalCutaway } from "./HospitalCutaway";
import { simulateHospital, SIMULATION_HORIZON_DAYS as days } from "@/lib/hospital-sim";
import { HOSPITAL_STORYBOARD } from "@/lib/hospital-storyboard";
import "./DigitalIntake.css";

const before = simulateHospital([]);
const after = simulateHospital(["front-door"]);
const steps = ["opening", "preview", "result", "diagnostics"] as const;
const actions = ["Preview digital intake", "Apply digital intake", "Locate diagnostics", "Replay digital intake"];
const gain = after.completed - before.completed;
const gainLabel = gain === 3 ? "Three" : String(gain);
const titles = [
  "Patients are waiting at intake.",
  "Preview digital intake",
  `The intake queue fell. ${gainLabel} more journeys finished.`,
  before.constraint === after.constraint && after.constraint === "diagnosis"
    ? "Diagnostics remains the hospital bottleneck."
    : `${after.stageResults[after.constraint].name} limits hospital flow.`,
];

export function DigitalIntake() {
  const [index, setIndex] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const applied = index >= 2;
  const diagnostic = index === 3;
  const simulation = applied ? after : before;
  const focus = diagnostic ? after.constraint : "access";
  const department = diagnostic ? "Diagnostics" : "Intake";
  const baseline = before.stageResults.access;
  const treated = after.stageResults.access;
  const measures = [
    {label: "Peak patients waiting at intake", before: baseline.peakQueue, after: treated.peakQueue},
    {label: `Journeys completed in ${days} days`, before: before.completed, after: after.completed, unit: `of ${before.episodes}`},
  ];
  function advance() {
    setIndex((index + 1) % steps.length);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }
  return <section className="intake-lab" data-moment={steps[index]}>
    <header className="intake-mast"><p>Hospital lab <span>/</span> Digital intake</p>
      <h1>If fewer patients wait at intake, how many more finish their hospital journey?</h1>
    </header>
    <div className="intake-layout">
      <article className="intake-reading">
        <h2 tabIndex={-1} ref={heading}>{titles[index]}</h2>
        {index === 1 && <p>{HOSPITAL_STORYBOARD[0].intervention.detail}</p>}
        {diagnostic && <p>Its peak queue grew from <b>{before.stageResults[focus].peakQueue}</b> to <b>{after.stageResults[focus].peakQueue}</b> patients.</p>}
        <table aria-label="Digital intake evidence">
          <caption>{applied ? "Digital intake comparison" : "Before digital intake"}</caption>
          <thead><tr><th scope="col">Measure</th><th scope="col">Before</th>{applied && <th scope="col">After</th>}</tr></thead>
          <tbody>{measures.map(m => <tr key={m.label}><th scope="row">{m.label}</th>
            <td>{m.before}{m.unit && <small>{m.unit}</small>}</td>
            {applied && <td>{m.after}{m.unit && <small>{m.unit}</small>}</td>}</tr>)}</tbody>
        </table>
        <p className="intake-note">One {days}-day trace of {before.episodes} synthetic patient journeys.</p>
        {diagnostic ? <a className="intake-replay" href="#case" onClick={e => {e.preventDefault(); advance();}}>{actions[index]}</a> :
          <button className="intake-action" onClick={advance}>{actions[index]} <span aria-hidden="true">→</span></button>}
        <details className="intake-details"><summary>Supporting evidence</summary>
          <p>Average wait at intake before digital intake was {baseline.averageWaitHours.toFixed(1)} hours.{applied && ` After digital intake it was ${treated.averageWaitHours.toFixed(1)} hours.`}</p>
          <p>Peak queue counts patients waiting at the same time. Completed journeys count patients who finished every stage within {days} days.</p>
        </details>
      </article>
      <figure className="intake-map"><figcaption>Hospital cutaway <strong>{department}</strong></figcaption>
        <HospitalCutaway simulation={simulation} activeLevers={simulation.activeLevers} focusStage={focus}
          dashboardStage={focus} focusLabel={department} departmentMarker={department} painPoints={[]} showHeader={false}
          title={`Hospital cutaway focused on ${department}`} />
      </figure>
    </div>
  </section>;
}
