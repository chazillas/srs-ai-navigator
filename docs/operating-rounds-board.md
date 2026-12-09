**Consultation receipt**

Resolved plugin: Paul, the Master of Timeless Design. Instruction package c2/instructions successfully loaded and applied for this fresh consultation.

---

## Hospital Lab redesign brief — The operating rounds board

**Design for the question a hospital leader asks on rounds: “What changed here, and where are people still waiting?”** Give the screen a reading order that answers it in one pass. First show the current decision, then the local evidence, then the consequence for the hospital. Keep the cutaway as a spatial reference throughout the case.

### What the original simulator shows

I inspected the original #case interface at desktop and phone widths and ran the original simulation across its seven cumulative configurations. The starting screen gives “Run guided demo” the strongest color while the manual deployment action competes with Back, Copy beat link, Replay cycle, Stage view, Reset and Hide explainers. At phone width the controls consume much of the opening view, “Next beat” loses the intervention name, and copy wraps inside narrow controls. The result can appear in both the cutaway and the explanatory area. The dashboard gives completed patients as both a fraction and a percentage while the clinical story, local signal and system constraint occupy different parts of the screen. “Waiting at once” needs a stage and time definition.

The model follows 600 illustrative episodes over 30 days. Each row adds one intervention to the preceding row. Local results below compare those two configurations. The rightmost value is the model’s highest-pressure stage after that change.

| Cumulative configuration | Local evidence | Episodes completed by day 30 | Median journey | Staff touches per patient | Modeled constraint |
|---|---|---:|---:|---:|---|
| Starting hospital | Access wait averages 56.7 h | 298 | 15 days | 24 | Diagnostics |
| Digital Front Door | Average access wait 56.7 → 10.0 h | 301 | 14 days | 22 | Diagnostics |
| Clinical Diagnosis | Average diagnostic wait 169.6 → 9.3 h | 330 | 11 days | 21 | Surgical readiness |
| Precision Medicine | Peak queue awaiting surgery 106 → 33 | 327 | 11 days | 20 | Robotic OR |
| Robotics | Surgeries completed 228 → 311 | 318 | 13 days | 20 | Longitudinal care |
| Longitudinal Care | Average follow-up wait 141.9 → 15.1 h | 431 | 7 days | 19 | Surgical readiness |
| Task Automation | Staff touches per patient 19 → 7 | 474 | 6 days | 7 | Recovery / inpatient care |

### Compose the screen

1. **Header.** Replace the large permanent slogan with the current chapter name as the page heading. Above it use “Hospital Lab · 30-day simulation” and below it “600 illustrative episodes”. Keep Hospital Twin and Case 7B as visible sibling destinations. Display “Intervention 1 of 6 · Problem” close to the heading. Keep beat 1–19 in the share link and optional detailed progress. Let people navigate by six named interventions.
2. **Desktop decision board.** At widths of about 1024 px and above, use a 12-column grid with the reading panel spanning five columns and the cutaway seven. Keep the current chapter, one-sentence explanation, evidence and forward action in the reading panel. Give the cutaway a stable frame during transitions. Highlight only the active zone with a visible outline, short name and matching symbol in the panel. Show the independently calculated system constraint in a labeled line under the frame. Use one compact marker in the scene and put explanatory prose in the reading panel once.
3. **Phone and tablet.** Stack chapter name, plain-language question, local evidence, primary action, compact scene, then system results. Give “Deploy Digital Front Door” its own full-width button, allowing natural wrapping. Keep Back beside a labeled “Options” button on a second row. Show the six chapters in a native disclosure labeled with the current intervention. Give the cutaway an expand control with an accessible close action that returns focus. At 320 CSS px there should be no page-level horizontal scroll. At 200% zoom the heading, evidence, and controls must remain readable and reachable.
4. **Visual language.** Use a warm white reading surface, dark ink text, and a charcoal cutaway. Reserve one dark teal for the primary action and selected chapter. Use ochre with a distinct symbol for pressure. Use text and direction labels wherever a color indicates change. Give the title a 28–36 px responsive size, body copy at least 16 px and labels 14 px. Use tabular numerals for evidence. Start with 8 px spacing increments, 24 px between groups and a 44 px minimum target for controls. Keep short labels in sentence case and eliminate decorative pill outlines around static text.

### Make every step intentional

- **Problem.** Start with “Where does access slow down?” The patient-facing account is repeated registration. Put the average access wait beside it. Show “Modeled system constraint: Diagnostics” independently. Use “Deploy Digital Front Door” as the primary control and “Play guided tour” as the secondary entry.
- **Intervention.** Describe what changes at this location. Keep the current model configuration visible until the existing state machine commits the lever. Label the action “Apply operating change”. Do not display prospective values as observed results.
- **Result.** Lead with the local measure, its unit and comparison period. For Digital Front Door, write “Average access wait fell from 56.7 to 10.0 hours.” Below it show “301 of 600 completed by day 30 · 3 more than the previous step.” Use “See what changes next” to advance.
- **Reveal.** Indicate whether the finding is a modeled constraint, an operating friction or an investment implication using the existing storyboard classification. A reveal also introduces the following chapter. Keep all 19 canonical states and existing deep links. Avoid an extra confirmation or duplicate opening slide.
- **Final state.** Present 474 / 600 completed, 176 more than baseline, a median journey of 6 versus 15 days, and 7 versus 24 staff touches. Identify recovery as the modeled constraint. Attribute the staffed-bed investment proposal to the scenario. Offer “Compare all interventions” and “Replay case”.
- **Secondary controls.** Put Copy link to this step, Replay this intervention, Stage view, explanation visibility and Reset in Options. Keep pause visible during autoplay. Pause before manual navigation and restore a stable focus target after menus, chapter jumps or reset. Preserve guided playback, direct links, stage view, Case 7B and both scene renderers.

### Make the numbers legible and honest

Below the board show one compact “Hospital-wide results” strip: episodes completed out of 600, median journey and staff touches per patient. Give each measure an explicit reference, defaulting to “Previous intervention” on results and providing “Starting hospital” for cumulative comparison. Present a percentage alongside the denominator only on demand. Label the local queue “Peak patients waiting at [stage] during the run”. Use the simulator’s average-wait and stage-completion names. Put the 30-day horizon, denominator, simulation assumptions and queue definition in an accessible “How the model works” disclosure.

The Robotics result is the essential design test. Put “Surgeries completed: 228 → 311” beside “Completed hospital journeys: 327 → 318” and “Median journey: 11 → 13 days”. Attach “Compared with Precision Medicine” to the group. Highlight the observed trade-off without attributing a clinical cause the simulation has not established. After Longitudinal Care the story foregrounds administrative work while the model ranks surgical readiness highest. Give those findings separate labels. A responsive layout must preserve both.

### Development and acceptance

Reuse the canonical story reducer, model, metric helpers and storyboard evidence definitions. Source local results from the preceding and current configurations and hospital-wide totals from the selected model result. Use an explicit before/after pair for the toggle, including backward navigation. Source focused zone from the story and constraint from simulation.constraint. Share a single presentation model across the accessible DOM, 2D and 3D views. Drive current chapter, copied URL, playback and comparison from the same state. Avoid storing formatted values or the numbers above as application data.

Start with semantic DOM and the decision controls, then wire comparisons, then adapt the two renderers. Test all 19 direct links, Back/forward progression, replay, reset, autoplay pause, the sixth intervention and browser refresh. At desktop, 390 px and 320 px verify that the action preserves its name, the evidence precedes the scene on mobile and zoom does not obscure controls. Verify keyboard access and visible focus, one polite announcement per step, contrast on primary and secondary text, reduced-motion support, and a complete readable case with WebGL unavailable. Check the seven reference configurations against the table. Have a first-time reviewer identify the first action, the current modeled constraint, and both sides of the Robotics trade-off without opening Options.

Original simulator and data source: [Hospital Lab](https://chazillas.github.io/srs-ai-navigator/#case) · [Original simulator source inspected](https://github.com/chazillas/srs-ai-navigator/tree/f47c6d69c94cfd2b531153a7835dee1d458f83cb).
