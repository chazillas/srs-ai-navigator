Charles, I’d build the redesign around the first result I verified in the live lab. **After Digital Front Door, the number of patients waiting at intake falls from 85 to 19. Yet only three more patients complete the hospital journey, from 298 to 301 out of 600. Diagnostics limits flow both before and after the change.**

That’s a good teaching moment. A hospital leader can appreciate what changed for the 66 people who would otherwise be waiting at intake and still ask, “What would help more patients get all the way home?” The current screen makes the visitor assemble that insight from a floating callout, a small dashboard, and an animation. I’d make that question the organizing principle of the lab.

# Hospital Flow Lab redesign brief

## 1. Design the first two screens together

Treat the opening screen and the first result as a pair. The visitor should recognize the same hospital, the same intake measure, and the same group of 600 simulated patients on both screens. Keep those elements in the same positions so the change is easy to see.

| Element | Opening screen | After applying Digital Front Door |
|---|---|---|
| Page title | **Hospital Flow Lab** | **Hospital Flow Lab** |
| Main headline | **85 patients are waiting at intake** | **66 fewer patients are waiting at intake** |
| Explanation | “Patients repeat their information at registration and intake. See what happens when their information follows them.” | “Intake moves faster. Across the hospital, three more patients complete their journey. Diagnostics still limits how many get through.” |
| Local evidence | **85** waiting at intake · **2.4 days** average intake wait | **85 → 19** waiting at intake · **2.4 days → 10 hours** average intake wait |
| Hospital-wide evidence | **298 of 600** journeys completed | **298 → 301 of 600** journeys completed |
| Map | Label intake as the area in view. Identify diagnostics separately as the system constraint. | Keep intake in view long enough to read its result. Make diagnostics the next place to inspect. |
| Primary action | **Preview Digital Front Door** | **Inspect diagnostics →** |

The verb **Preview** matters. On the live site, I clicked **Deploy Digital Front Door** and reached an explanation. Zero interventions were active and all metrics were still at baseline. The following click, **Apply operating change**, produced the result. Keep the preview because it explains the intervention, and label both clicks precisely. On the preview screen, use **Apply Digital Front Door**.

## 2. Give the layout a stable reading order

**Desktop:** Use a centered workspace around 1,200 CSS pixels wide, with roughly 40% for the explanation and 60% for the hospital cutaway. Put the explanation on the left, the hospital on the right, and the detailed comparison directly below both. The screenshots have enough horizontal room for these elements to sit beside each other. Use that room to enlarge the words and numbers people need to read.

| Region | Implementation direction |
|---|---|
| Lab header | One row with **Hospital Flow Lab**, the **Hospital twin / Case 7B** tabs, and **Presentation mode**. Keep the site’s chapter navigation visually quieter. Consolidate the repeated “Hospital Flow Lab,” “System view,” and “Hospital operating twin” labels. Put “Illustrative simulation · No patient data” beside the lab title in readable text. |
| Left column | In order, show the intervention and phase, a headline describing the current condition, a two-sentence explanation, the local and hospital-wide figures, and the primary action. Keep the action in a consistent location across phases. |
| Right column | Give the cutaway a stable frame and a short caption naming the area in view. Put a compact label on the relevant department. Move the explanatory paragraph out of the map. |
| Below the workspace | Provide **All measures**, **Explore the six interventions**, and **Model assumptions**. Let people inspect details while retaining their place in the experiment. |
| Utilities | Group **Play guided demo**, **Copy link to this step**, **Replay this intervention**, and **Restart lab** under a secondary controls menu. Keep **Pause** visible whenever the demo is playing. |

At **1280 × 800**, aim to show the headline, the two principal figures, the relevant hospital floor, and the next action together. Let the detailed measures scroll. Shrinking the type to fit the whole experience into one viewport recreates the current problem.

## 3. Give the hospital cutaway a specific job

The cutaway is the most distinctive part of this lab. Its job is to answer **“Where in the hospital is this happening?”** The figures beside it answer **“How much did it matter?”**

- **Frame the department people are reading about.** On entry, show enough of the building to establish orientation, with an identifiable intake entrance. In the screenshots, the parking lot, roadway, and aircraft are sometimes easier to distinguish than the area under discussion. Reduce their contrast and give the active department a stronger edge, brighter interior, and readable name.
- **Distinguish the area in view from the system constraint.** At baseline, label the intake marker **In view · Intake** and identify **System constraint · Diagnostics** beside the hospital-wide measure. When both refer to diagnostics, one map marker suffices. Drive each label from its respective model field. This avoids telling visitors that an intervention *created* a bottleneck that already existed.
- **Keep the explanation still while the camera moves.** In the surgical readiness and operating-room screenshots, the visitor has to hunt for a paragraph that changes sides and partly covers the room. Use a fixed text column. Inside the scene, retain only short labels anchored to locations and clamped within the frame.
- **Move the camera when the location changes.** Applying the first intervention should hold on intake so people can compare before and after. Selecting **Inspect diagnostics** should move to imaging. Give the presenter control over that reveal.
- **Handle hospital-wide work differently.** “19 staff handoffs per patient” describes work across departments. Use a whole-building view and the handoff measure. Highlighting a single room would imply a geographic precision the measure does not support.

## 4. Make each number answer a clear question

The current dashboard gives `298 / 600` and `49.7%` separate visual weight, although they express the same result. Meanwhile, headings such as “ARRIVAL TO …” and “WAITING AT …” lose the words that give the quantities meaning. Use two prominent measures and a secondary table with complete labels.

| Measure | Display rule |
|---|---|
| **Patients waiting at intake**, **Patients waiting for diagnostics**, etc. | Always include the department in the label. Compare the same department before and after an intervention. When focus moves from 19 at intake to 193 at diagnostics, start a new local comparison. Those numbers describe different queues. |
| **Journeys completed** | Use **301 of 600** as the main figure and **3 more than before** as its comparison. The percentage can appear alongside the count in expanded details. Include the modeled time horizon in the measure definition. |
| **Median time from arrival to home** | Show the full measure and unit, such as **14 days**. Distinguish this median from the *average* wait at a particular stage. |
| **Staff handoffs per patient** | Use plain language and show the previous value when it changes. Promote this to the local headline measure during Task Automation. |
| **Comparison reference** | Default each result to **Before this intervention**. Offer **Compare with original baseline** in the detailed table. Label the reference every time a delta appears. |

That last rule matters later in the sequence. Two supplied screenshots show **330** completed journeys followed by **327**. The latter is **29 above the original baseline of 298** and **3 below the preceding pictured result**. A green “+29” tells only half the story. Show the selected reference explicitly, and attribute a change to an intervention only when the model supports that interpretation.

## 5. Organize the experience around six interventions

Keep the existing 19 story states addressable for playback and shared links. In the visitor interface, show the intervention name and a meaningful phase, such as **Digital Front Door · Preview**. “04 / 19 states” is useful to someone debugging a sequence. A presenter needs to know where they are in the argument.

| Intervention | Question the interface should help the visitor answer |
|---|---|
| **Digital Front Door** | If patients give their information once, how much sooner do they get through intake, and how many more finish the journey? |
| **Clinical Diagnosis** | Once patients reach imaging, how long do they wait for scans and results? What happens to surgical readiness afterward? |
| **Precision Medicine** | After diagnosis, how many patients are still waiting for labs, clearance, or a plan before surgery? |
| **Robotics** | When operating rooms sit idle between cases, what changes after setup and turnover improve? |
| **Longitudinal Care** | After surgery, who owns the next step home? How does the modeled journey change when follow-up is coordinated? |
| **Task Automation** | How many staff handoffs does each patient encounter, and what does the model show after routine work is automated? |

Replace **Waiting / Materializing / Materialized** with **Upcoming / Previewing / Applied**. Show a checkmark and the word **Applied** together. If selecting a later intervention reconstructs a scenario with earlier interventions already applied, say so before the jump. A visitor opening a shared link midway should be able to see which interventions produced the displayed state.

At the final state, show the **original baseline and final result side by side**, along with the remaining modeled constraint. Offer **Review interventions** and **Restart lab**. Give the sequence an ending that a presenter can leave on screen for discussion.

## 6. Set visual and interaction standards

- **Typography:** Start with 32–40 px for the state headline, 30–36 px for the two principal figures, 16–18 px for explanations, and 14–16 px for labels. Use sentence case and tabular numerals. Let long labels wrap. Reserve all caps and wide letter spacing for occasional short identifiers.
- **Color:** Keep the deep navy setting and mint primary action. Use a warm outline and a text label to identify the area under pressure. Reserve color on metrics for changes with a clear interpretation. Six intervention colors, plus status colors and button colors, are too many meanings to decode at once.
- **Mobile:** When the two-column layout no longer fits, stack the headline, two principal measures, primary action, map, and detailed measures in that order. Replace the six narrow tiles with an expandable list showing the current intervention. Check at 390 px and 320 px wide. A user should be able to complete the lab without dragging the model or scrolling sideways.
- **Presentation mode:** Enlarge the state headline, key figures, and department label. Hide the surrounding chapter navigation. Keep **Previous**, **Next**, **Pause** when playing, and **Exit presentation** available. Scope arrow keys to the active presentation so advancing a lab step cannot accidentally move to the next chapter.
- **Accessibility:** Use native buttons, visible keyboard focus, and generous touch targets. Announce the result once after each committed change. In reduced-motion mode, cut directly to the new framing. If the 3D scene cannot render, the department name, intervention, figures, and navigation should still provide a complete lab experience.

## 7. Build and accept one complete intervention first

I’d commission **baseline → preview Digital Front Door → apply → inspect diagnostics** as the first deliverable. It exercises the hardest design decisions in four screens. Review it in a staging browser before extending the pattern across the other five interventions.

| Acceptance check | Pass condition |
|---|---|
| **First visit** | At desktop and phone sizes, a visitor can find the intake queue, completed journeys, and first action. Each measure has a complete visible label. |
| **Preview integrity** | Selecting **Preview Digital Front Door** explains the change. The baseline values remain 85 at intake and 298 of 600 completed, with zero interventions applied. |
| **Observable result** | Selecting **Apply Digital Front Door** visibly shows intake **85 → 19** and completed journeys **298 → 301 of 600** together. The visitor can read both before advancing. |
| **Accurate constraint** | The visible interface identifies diagnostics as the modeled constraint at baseline and after the intervention. **Inspect diagnostics** changes the area in view and labels its queue separately. |
| **State consistency** | Back, replay, guided playback, and opening a copied step link produce the same phase, applied interventions, map focus, and values. Repeated activation cannot apply an intervention twice. |
| **Readable presentation** | Test at 1440 × 900, 1280 × 800, 390 × 844, and 320 px wide, plus keyboard-only and reduced-motion use. No essential label is clipped, and no callout obscures the active room. |
| **Comprehension** | Give five first-time viewers the opening screen and ask them to try the first change. Proposed target: at least four can explain unaided what improved at intake, how many more patients finished, and which department still limits flow. |

I verified the opening, preview, and first applied result directly in the deployment. The later-state examples come from your six screenshots. The breakpoints, type sizes, and comprehension target are proposed design criteria. **For the first review, ask the team to demonstrate the intake result at laptop size and then at phone size.** If the difference between 66 fewer waiting and three more finishing is clear in both, the redesign is doing its most important job.