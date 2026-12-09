---
title: "Detection Engineering Challenge"
description: "A five-phase follow-on to the Null National Bank Threat Hunting Challenge"
---

# Operation CinderLink: Detection Engineering

## Continuation of the Threat Hunting Challenge

The Threat Hunting team has completed its investigation of Operation CinderLink.
Now the SOC must turn the evidence into detections that can identify the
campaign, survive benign activity, and provide useful context to responders.

This is a separate challenge with five phase pages. It reuses the Threat Hunting
lab's Splunk VM, phase datasets, threat intelligence, and campaign storyline.
Complete all five Threat Hunting phases first, then continue here in the same
browser so your hunting progress can unlock Detection Engineering Phase 1.

## Your mission

For each phase, build and validate Splunk detections using the corresponding
`dataset_phase` data. Record the SPL, required sources and fields, positive test
events, a benign or misleading test, tuning decisions, and the context the
resulting alert should include. Each page has ten evidence flags; submit all ten
to unlock the next phase.

The flags validate selected scenario evidence, not the quality of your SPL.
Have an instructor review the saved detections and test cases. Progress is
stored in this browser; the client-side challenge is an exercise mechanic, not
access control.

## Five-phase sequence

{{< cards cols="2" >}}
{{< card link="/docs/05_detection/5.1_labs/detection-engineering/challenge-01/" title="Phase 1 · Supply-Chain Detection" icon="beaker" subtitle="Establish the first detections from the initial campaign activity." >}}
{{< card link="/docs/05_detection/5.1_labs/detection-engineering/challenge-02/" title="Phase 2 · Persistence and Reconnaissance" icon="eye" subtitle="Develop detections around persistence and discovery behavior." >}}
{{< card link="/docs/05_detection/5.1_labs/detection-engineering/challenge-03/" title="Phase 3 · Identity and Credentials" icon="key" subtitle="Investigate identity-related activity and credential risks." >}}
{{< card link="/docs/05_detection/5.1_labs/detection-engineering/challenge-04/" title="Phase 4 · Lateral Movement and Staging" icon="server" subtitle="Build detections for movement between systems and data staging." >}}
{{< card link="/docs/05_detection/5.1_labs/detection-engineering/challenge-05/" title="Phase 5 · Egress and Residual Access" icon="globe" subtitle="Look for outbound activity and evidence of remaining access." >}}
{{< /cards >}}

Set Splunk's time picker to **All time**. Search the phase dataset and inspect
raw events before relying on extracted fields; field availability varies by
source. The [Threat Hunting Challenge](/docs/05_detection/5.1_labs/nullnationalbank/)
remains the source for environment setup and the original investigation.

[Start Phase 1](challenge-01/)
