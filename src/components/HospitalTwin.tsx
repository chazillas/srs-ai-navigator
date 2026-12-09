import { useEffect, useMemo, useRef, useState } from "react";
import "./RoundsBoard.css";
import {
  HospitalCutaway,
  type CutawayAnchor,
  type HospitalCalloutVisualState,
  type HospitalPainPoint,
} from "@/components/HospitalCutaway";
import {
  LEVER_META,
  LEVER_SEQUENCE,
  SIMULATION_EPISODES,
  SIMULATION_HORIZON_DAYS,
  scenarioSignature,
  simulateHospital,
  type LeverId,
  type SimulationResult,
  type StageId,
} from "@/lib/hospital-sim";
import {
  HOSPITAL_STORYBOARD,
  hospitalPressureLabel,
  hospitalStoryMetricValue,
  type HospitalPressureId,
  type HospitalStoryCycle,
  type HospitalStoryPressure,
} from "@/lib/hospital-storyboard";
import { humanPressureValue, humanReceipt } from "@/lib/metric-language";
import {
  HOSPITAL_STORY_DWELL_MS,
  HOSPITAL_STORY_STATES,
  advanceHospitalStory,
  currentHospitalStoryCycle,
  currentHospitalStoryPressure,
  hospitalStoryStateIndex,
  isHospitalStoryComplete,
  materializingHospitalStoryLever,
  retreatHospitalStory,

  type HospitalStoryState,
} from "@/lib/hospital-story";

const STAGE_ANCHORS: Record<StageId, CutawayAnchor> = {
  access: { x: 42, y: 65 },
  diagnosis: { x: 36, y: 20 },
  precision: { x: 56, y: 22 },
  readiness: { x: 32, y: 40 },
  robotics: { x: 55, y: 41 },
  care: { x: 75, y: 43 },
  longitudinal: { x: 88, y: 70 },
};

const STAGE_CALLOUTS: Record<StageId, CutawayAnchor> = {
  access: { x: 5, y: 40 },
  diagnosis: { x: 4, y: 5 },
  precision: { x: 62, y: 4 },
  readiness: { x: 3, y: 30 },
  robotics: { x: 58, y: 39 },
  care: { x: 66, y: 26 },
  longitudinal: { x: 61, y: 38 },
};

const PRESSURE_VISUALS: Record<HospitalPressureId, { anchor: CutawayAnchor; callout: CutawayAnchor }> = {
  "access-friction": { anchor: STAGE_ANCHORS.access, callout: STAGE_CALLOUTS.access },
  "diagnosis-constraint": { anchor: STAGE_ANCHORS.diagnosis, callout: STAGE_CALLOUTS.diagnosis },
  "readiness-constraint": { anchor: STAGE_ANCHORS.readiness, callout: STAGE_CALLOUTS.readiness },
  "or-capacity-constraint": { anchor: STAGE_ANCHORS.robotics, callout: STAGE_CALLOUTS.robotics },
  "discharge-continuity-constraint": {
    anchor: STAGE_ANCHORS.longitudinal,
    callout: STAGE_CALLOUTS.longitudinal,
  },
  "administrative-handoffs": { anchor: { x: 77, y: 18 }, callout: { x: 62, y: 3 } },
  "recovery-capacity-constraint": { anchor: STAGE_ANCHORS.care, callout: STAGE_CALLOUTS.care },
};

type HospitalSceneModel = {
  pressure: HospitalStoryPressure;
  simulation: SimulationResult;
  callout: HospitalPainPoint;
  focusStage: StageId;
  focusAnchor: CutawayAnchor;
  dashboardLabel: string;
  materializingLever?: LeverId;
};

function pressureVisualState(pressure: HospitalStoryPressure): HospitalCalloutVisualState {
  return pressure.kind === "system-constraint" || pressure.kind === "investment-constraint"
    ? "constraint"
    : "pressure";
}

function buildSceneModel(
  story: HospitalStoryState,
  cycle: HospitalStoryCycle,
  before: SimulationResult,
  after: SimulationResult,
): HospitalSceneModel {
  const beat = story.beat;
  const pressure = currentHospitalStoryPressure(story) ?? cycle.pressure;
  const visual = PRESSURE_VISUALS[pressure.id];
  const simulation = beat === "surface" || beat === "materialize" ? before : after;
  const focusStage = pressure.stage ?? simulation.constraint;

  if (beat === "materialize") {
    return {
      pressure,
      simulation,
      focusStage,
      focusAnchor: visual.anchor,
      dashboardLabel: hospitalPressureLabel(pressure),
      materializingLever: cycle.lever,
      callout: {
        id: `${cycle.lever}:solution`,
        title: cycle.intervention.title,
        detail: cycle.intervention.detail,
        kicker: `AI response · ${LEVER_META[cycle.lever].name}`,
        value: `Responding to: ${cycle.pressure.title}`,
        stage: pressure.stage,
        severity: "watch",
        anchor: visual.anchor,
        callout: visual.callout,
        resolvedBy: cycle.lever,
        visualState: "solution",
      },
    };
  }

  if (beat === "resolve") {
    return {
      pressure,
      simulation,
      focusStage,
      focusAnchor: visual.anchor,
      dashboardLabel: cycle.resolution.receipt,
      callout: {
        id: `${cycle.lever}:resolved`,
        title: cycle.resolution.title,
        detail: cycle.resolution.detail,
        kicker: cycle.resolution.kicker,
        resolvedLabel: cycle.resolution.receipt,
        value: humanReceipt(cycle.resolution.metric, before, after),
        stage: pressure.stage,
        severity: "watch",
        anchor: visual.anchor,
        callout: visual.callout,
        resolvedBy: cycle.lever,
        visualState: "resolved",
      },
    };
  }

  const state = pressureVisualState(pressure);
  return {
    pressure,
    simulation,
    focusStage,
    focusAnchor: visual.anchor,
    dashboardLabel: hospitalPressureLabel(pressure),
    callout: {
      id: `${pressure.id}:${beat}`,
      title: pressure.title,
      detail: pressure.detail,
      kicker: pressure.label,
      value: humanPressureValue(pressure, simulation),
      stage: pressure.stage,
      severity: state === "constraint" ? "critical" : "pressure",
      anchor: visual.anchor,
      callout: visual.callout,
      visualState: state,
    },
  };
}

function cloneCanonicalState(index: number): HospitalStoryState {
  const state = HOSPITAL_STORY_STATES[index] ?? HOSPITAL_STORY_STATES[0];
  return { ...state, activeLevers: [...state.activeLevers] };
}

export function HospitalTwin({ onOpenCase }: { onOpenCase: () => void }) {
  const [story, setStory] = useState<HospitalStoryState>(() => {
    const params = new URLSearchParams(window.location.hash.split("?")[1]);
    const beat = params.get("beat") ?? "";
    return cloneCanonicalState(/^\d+$/.test(beat) ? Number(beat) - 1 : 0);
  });
  const [copiedBeat, setCopiedBeat] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isStageMode, setIsStageMode] = useState(false);
  const [showCallouts, setShowCallouts] = useState(true);
  const interactionLockUntil = useRef(0);
  const baseline = useMemo(() => simulateHospital([]), []);
  const cycle = currentHospitalStoryCycle(story) ?? HOSPITAL_STORYBOARD[0];
  const cycleIndex = HOSPITAL_STORYBOARD.indexOf(cycle);
  const before = useMemo(
    () => simulateHospital(LEVER_SEQUENCE.slice(0, Math.max(0, cycleIndex))),
    [cycleIndex],
  );
  const after = useMemo(
    () => simulateHospital(LEVER_SEQUENCE.slice(0, Math.max(0, cycleIndex) + 1)),
    [cycleIndex],
  );
  const scene = useMemo(() => buildSceneModel(story, cycle, before, after), [after, before, cycle, story]);
  const stateIndex = hospitalStoryStateIndex(story);
  const storyComplete = isHospitalStoryComplete(story);
  const activeLevers = story.activeLevers;

  const materializingLever = materializingHospitalStoryLever(story);
  const nextCycle = story.beat === "reveal" ? HOSPITAL_STORYBOARD[cycleIndex + 1] : undefined;
  const railFocusLever = nextCycle?.lever ?? cycle.lever;
  const evidenceAligned = story.beat === "resolve"
    || scene.pressure.evidenceBasis !== "simulation-constraint"
    || scene.pressure.stage === scene.simulation.constraint;

  useEffect(() => {
    if (!isPlaying) return;

    const handle = window.setTimeout(() => {
      if (storyComplete) {
        setIsPlaying(false);
      } else {
        setStory((current) => advanceHospitalStory(current));
      }
    }, HOSPITAL_STORY_DWELL_MS[story.beat]);
    return () => window.clearTimeout(handle);
  }, [isPlaying, story.beat, storyComplete]);

  useEffect(() => {
    document.body.classList.toggle("hospital-stage-mode", isStageMode);
    if (isStageMode) window.scrollTo({ top: 0, behavior: "instant" });
    return () => document.body.classList.remove("hospital-stage-mode");
  }, [isStageMode]);

  function guardInteraction(action: () => void) {
    const now = performance.now();
    if (now < interactionLockUntil.current) return;
    interactionLockUntil.current = now + 420;
    action();
  }

  async function copyBeatLink() {
    const link = new URL(window.location.href);
    link.hash = `case?beat=${stateIndex + 1}`;
    try {
      await navigator.clipboard.writeText(link.href);
      setCopiedBeat(stateIndex);
    } catch {
      window.prompt("Copy this story link", link.href);
    }
  }

  function toggleGuidedRun() {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (storyComplete) setStory(cloneCanonicalState(0));
    setIsPlaying(true);
  }

  function stepForward() {
    guardInteraction(() => {
      setIsPlaying(false);
      setStory((current) => advanceHospitalStory(current));
    });
  }

  function stepBack() {
    guardInteraction(() => {
      setIsPlaying(false);
      setStory((current) => retreatHospitalStory(current));
    });
  }

  function replayCycle() {
    setIsPlaying(false);
    const replayIndex = (nextCycle ? cycleIndex + 1 : cycleIndex) * 3;
    setStory(cloneCanonicalState(replayIndex));
  }

  function jumpToLever(lever: LeverId) {
    setIsPlaying(false);
    const targetCycle = HOSPITAL_STORYBOARD.findIndex((candidate) => candidate.lever === lever);
    const targetIndex = targetCycle <= 0 ? 0 : targetCycle * 3;
    setStory(cloneCanonicalState(targetIndex));
  }

  function reset() {
    setIsPlaying(false);
    setStory(cloneCanonicalState(0));
  }

  const chapter = nextCycle ?? cycle;
  const reading = scene.simulation;
  const previousCount = Math.max(0, reading.activeLevers.length - 1);
  const previous = useMemo(() => simulateHospital(LEVER_SEQUENCE.slice(0, previousCount)), [previousCount]);
  const [reference, setReference] = useState("previous");
  const comparison = reference === "starting" || storyComplete ? baseline : previous;
  const comparisonName = comparison.activeLevers.length ? LEVER_META[comparison.activeLevers.at(-1)!].name : "Starting hospital";
  const metric = chapter.resolution.metric;
  const localName = {
    "front-door": "Average access wait",
    diagnosis: "Average diagnostic wait",
    precision: "Peak patients waiting at surgical readiness during the run",
    robotics: "Surgeries completed",
    longitudinal: "Average follow-up wait",
    automation: "Staff touches per patient",
  }[chapter.lever];
  const hours = metric.measure === "stage-average-wait";
  const local = (result: SimulationResult) => {
    const value = hospitalStoryMetricValue(metric, result);
    return hours ? value.toFixed(1) : String(value);
  };
  const resolved = story.beat === "resolve";
  const phase = {surface:"Problem",materialize:"Intervention",resolve:"Result",reveal:"Reveal"}[story.beat];
  const name = LEVER_META[chapter.lever].name;
  const zone = scene.pressure.id === "administrative-handoffs" ? "Administration" : reading.stageResults[scene.focusStage].shortName;
  const constraint = reading.constraint === "readiness" ? "Surgical readiness" : reading.stageResults[reading.constraint].name;
  const action = storyComplete ? "Compare all interventions" : resolved ? "See what changes next" : story.beat === "materialize" ? "Apply operating change" : `Deploy ${name}`;
  const question = storyComplete ? "Where should the hospital invest next?" : story.beat === "surface" ? "Where does access slow down?" : story.beat === "materialize" ? cycle.intervention.title : resolved ? (cycle.lever === "robotics" ? "More surgeries, fewer completed journeys." : cycle.resolution.title) : scene.pressure.title;
  const explanation = storyComplete ? "The scenario proposes investing in staffed recovery beds." : story.beat === "materialize" ? cycle.intervention.detail : resolved ? "" : scene.pressure.detail;
  const heading = useRef<HTMLHeadingElement>(null);
  const options = useRef<HTMLDetailsElement>(null);
  const chapters = useRef<HTMLDetailsElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded,setExpanded] = useState(false);
  const [compareAll,setCompareAll] = useState(false);
  function navigateWithFocus(fn: () => void) {
    setIsPlaying(false);
    fn();
    if (options.current) options.current.open = false;
    if (chapters.current) chapters.current.open = false;
    heading.current?.focus({preventScroll:true});
  }
  useEffect(() => {
    history.replaceState(history.state,"",`#case?beat=${stateIndex+1}`);
    setReference("previous");
    setCompareAll(false);
  },[stateIndex]);
  useEffect(() => {
    function followHash() {
      if (!location.hash.startsWith("#case")) return;
      const index = Number(new URLSearchParams(location.hash.split("?")[1]).get("beat") ?? 1)-1;
      setIsPlaying(false);
      setStory(cloneCanonicalState(index));
    }
    window.addEventListener("hashchange",followHash);
    return () => window.removeEventListener("hashchange",followHash);
  },[]);
  const sceneView = <HospitalCutaway simulation={reading} baseline={baseline} activeLevers={activeLevers} isPlaying={isPlaying}
    painPoints={[scene.callout]} activePainPointId={scene.callout.id} materializingLever={scene.materializingLever}
    storyBeat={story.beat} focusStage={scene.focusStage} focusAnchor={scene.focusAnchor} cameraTarget={scene.focusAnchor}
    dashboardStage={reading.constraint} roundsMarker={zone} title="Hospital cutaway" showHeader={false} />;
  const delta = reading.completed - (storyComplete ? baseline : before).completed;
  return <section className="rounds" data-story-beat={story.beat} data-story-index={stateIndex} data-story-state-id={story.stateId}
    data-story-cycle={cycle.id} data-story-pressure={scene.pressure.id} data-story-evidence-aligned={evidenceAligned}
    data-story-simulation={scenarioSignature(reading)} data-story-lever={materializingLever ?? railFocusLever}>
    <div className="rounds-inner">
      <div className="rounds-board">
        <article className="rounds-reading">
          <p className="rounds-kicker">Hospital Lab · {SIMULATION_HORIZON_DAYS}-day simulation</p>
          <h1 tabIndex={-1} ref={heading}>{name}</h1>
          <p>{SIMULATION_EPISODES} illustrative episodes</p>
          <p className="rounds-phase">Intervention {chapter.number} of {LEVER_SEQUENCE.length} · {phase}</p>
          <h2>{question}</h2>
          {showCallouts && explanation && <p>{explanation}</p>}
          <div className="rounds-evidence">
            <small>◇ {zone} · {story.beat === "reveal" ? scene.pressure.kind === "investment-constraint" ? "Investment implication" : scene.pressure.kind === "operating-friction" ? "Operating friction" : "Modeled constraint" : "Local evidence"}</small>
            <strong>{storyComplete ? `${reading.completed} of ${reading.episodes} completed by day ${SIMULATION_HORIZON_DAYS}` :
              resolved && hours ? `${localName} fell from ${local(before)} to ${local(after)} hours.` :
              `${localName}: ${resolved ? local(before)+" → " : ""}${local(reading)}${hours ? " hours" : ""}`}</strong>
            {resolved && <small>Compared with {before.activeLevers.length ? LEVER_META[before.activeLevers.at(-1)!].name : "Starting hospital"}</small>}
            {resolved && cycle.lever === "robotics" ? <p>Completed hospital journeys: {before.completed} → {reading.completed}<br/>Median journey: {before.medianJourneyDays} → {reading.medianJourneyDays} days</p> :
              (resolved || storyComplete) && <p>{!storyComplete && `${reading.completed} of ${reading.episodes} completed by day ${SIMULATION_HORIZON_DAYS} · `}{Math.abs(delta)} {delta >= 0 ? "more" : "fewer"} than {storyComplete ? "baseline" : "the previous step"}</p>}
          </div>
          <button className="rounds-primary" data-testid="story-next" onClick={() => storyComplete ? setCompareAll(!compareAll) : stepForward()}>{action} <span aria-hidden="true">→</span></button>
          <div className="rounds-controls">
            <button data-testid="story-back" disabled={!stateIndex} onClick={stepBack}>← Back</button>
            <details ref={options}><summary>Options</summary><div className="rounds-menu">
              <button data-testid="story-copy-link" onClick={copyBeatLink}>{copiedBeat === stateIndex ? "Link copied" : "Copy link to this step"}</button>
              <button data-testid="story-replay" onClick={() => navigateWithFocus(replayCycle)}>Replay this intervention</button>
              <button data-testid="story-stage-mode" onClick={() => navigateWithFocus(() => setIsStageMode(!isStageMode))}>{isStageMode ? "Exit stage view" : "Stage view"}</button>
              <button data-testid="story-toggle-callouts" onClick={() => navigateWithFocus(() => setShowCallouts(!showCallouts))}>{showCallouts ? "Hide" : "Show"} explanations</button>
              <button data-testid="story-reset" onClick={() => navigateWithFocus(reset)}>Reset</button>
            </div></details>
            <button data-testid="story-play" onClick={storyComplete ? () => navigateWithFocus(reset) : toggleGuidedRun}>{storyComplete ? "Replay case" : isPlaying ? "Pause guided tour" : "Play guided tour"}</button>
          </div>
        </article>
        <figure className="rounds-frame"><div className="rounds-frame-head"><span>Hospital cutaway</span><button onClick={() => {setExpanded(true);dialog.current?.showModal();}}>Expand ↗</button></div>
          {!expanded && sceneView}
          <figcaption><span aria-hidden="true">◆</span> Modeled system constraint <strong>{constraint}</strong></figcaption>
        </figure>
      </div>
      <section className="rounds-results"><header><h2>Hospital-wide results</h2><label>Compare with {storyComplete ? <b>Starting hospital</b> : <select value={reference} onChange={e=>setReference(e.target.value)}><option value="previous">Previous intervention</option><option value="starting">Starting hospital</option></select>}</label></header>
        <dl>{[["Episodes completed by day "+SIMULATION_HORIZON_DAYS,reading.completed+" / "+reading.episodes,comparison.completed],["Median journey",reading.medianJourneyDays+" days",comparison.medianJourneyDays+" days"],["Staff touches per patient",reading.administrativeTouches,comparison.administrativeTouches]].map(([label,value,ref])=><div key={label}><dt>{label}</dt><dd>{value}</dd><small>{comparisonName} · {ref}</small></div>)}</dl>
      </section>
      {compareAll && <section className="rounds-history"><h2>All interventions</h2>{[baseline,...LEVER_SEQUENCE.map((_,i)=>simulateHospital(LEVER_SEQUENCE.slice(0,i+1)))].map((result,i)=><p key={i}><b>{i ? LEVER_META[LEVER_SEQUENCE[i-1]].name : "Starting hospital"}</b> · {result.completed} completed · {result.medianJourneyDays} days · {result.administrativeTouches} touches</p>)}</section>}
      <details className="rounds-disclosure" ref={chapters}><summary>Chapters · {name}</summary><nav>{LEVER_SEQUENCE.map(lever=><button key={lever} aria-current={lever===chapter.lever ? "step" : undefined} onClick={()=>navigateWithFocus(()=>jumpToLever(lever))}>{LEVER_META[lever].name}</button>)}</nav></details>
      <details className="rounds-disclosure"><summary>How the model works</summary><p>Each configuration replays the same seeded demand of {SIMULATION_EPISODES} illustrative episodes over {SIMULATION_HORIZON_DAYS} days. Demand is 40% routine surgical, 25% precision-eligible surgical oncology and 35% medical or chronic. Peak queue counts the most patients waiting simultaneously at a stage during the run. Completion counts journeys finished by day {SIMULATION_HORIZON_DAYS} ({Math.round(reading.completed/reading.episodes*100)}% here). Operating coefficients are scenario assumptions.</p></details>
      <button className="rounds-case" onClick={onOpenCase}>Inspect Case 7B →</button>
      <dialog ref={dialog} aria-label="Expanded hospital cutaway" onClose={()=>setExpanded(false)}><button autoFocus onClick={()=>dialog.current?.close()}>Close cutaway</button>{expanded && sceneView}</dialog>
      <p className="sr-only" aria-live="polite">{name}. {phase}. {question} Modeled system constraint: {constraint}.</p>
    </div>
  </section>;
}
