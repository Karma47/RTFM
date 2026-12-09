---
title: Detection Labs
description: Splunk threat hunting and detection engineering labs
---
Start with the threat-hunting scenario, then continue into detection engineering using the same investigation context.

{{< cards cols="2" >}}
{{< card link="/docs/05_detection/5.1_labs/nullnationalbank/" title="Null National Bank Threat Hunt" icon="eye" subtitle="A guided, multi-phase investigation in a simulated banking environment." >}}
{{< card link="/docs/05_detection/5.1_labs/detection-engineering/" title="Detection Engineering" icon="lightning-bolt" subtitle="Build and validate detections based on the threat-hunting findings." >}}
{{< card link="/docs/05_detection/5.1_labs/nullnationalbank/warm-up/" title="Start with the Warm-up" icon="beaker" subtitle="Practice the challenge workflow before the full lab." >}}
{{< card link="/docs/05_detection/5.1_labs/labdev/" title="Lab Development Notes" icon="server" subtitle="Review the environment setup and scenario-development notes." >}}
{{< /cards >}}

## Detection Engineering Challenge

The Detection Engineering Challenge is a separate, five-phase continuation of
the [Null National Bank Threat Hunting Challenge](nullnationalbank/). After
completing all five hunting phases, reuse the same Splunk environment, CinderLink
datasets, and campaign storyline to build and validate detections.

[Start the Detection Engineering Challenge](detection-engineering/)

##### Topic: Hypothesis Driven Threat Hunting
**Duration: 4.5 Hours**

**Description:** This Threat Hunting workshop is designed to provide participants with practical experience in identifying, investigating and analysing suspicious activities using a SIEM platform.

Participants will work within a preconfigured environment containing artificially generated security logs that simulate realistic cyber incidents.

Through guided and independent investigation exercises, participants will learn the following:
1. Develop threat hunting hypotheses
2. Analyse security events
3. Correlate logs from multiple sources
4. Identify IOCs and IOAs
5. Reconstruct incident timelines.

The workshop will follow a scenario-based approach, where participants act as Threat Hunters investigating a suspected security incident within a simulated enterprise environment using a Threat Intelligence Report.

##### Participant requirements

| Requirement         | Local VM                 | Hosted lab (VM)    |
| ------------------- | ------------------------ | ------------------ |
| Laptop              | Required                 | Required           |
| RAM                 | 8 GB minimum recommended | 4–8 GB recommended |
| VirtualBox / VMware | Required                 | Not required       |
| Web browser         | Required                 | Required           |
| Internet            | Download/setup           | Required           |
| Splunk installation | Preinstalled             | Preinstalled       |

# Null National Bank

## Security Operations Centre – Threat Hunting Exercise

Welcome to the Null National Bank cybersecurity exercise.

You have been assigned to the Security Operations Centre (SOC) investigation team.

Your objective is to investigate suspicious activity across the bank's hybrid infrastructure, identify attacker activity, and uncover evidence of compromise.

### Exercise objectives

- Investigate suspicious authentication activity.
- Identify compromised user accounts.
- Detect malicious execution and persistence.
- Investigate privilege escalation.
- Identify lateral movement.
- Determine the extent of the compromise.

### Exercise environment

The exercise simulates a hybrid enterprise environment containing:

- Active Directory infrastructure
- Windows workstations and servers
- Internal file and application servers
- DMZ-hosted web, database and mail servers
- Centralised Splunk SIEM

[Start Exercise](nullnationalbank/)

Each challenge contains 10 tasks. Share the initial password with participants
when the exercise begins. The next challenge password appears after all 10
flags are validated. Progress is stored in the participant's browser.

The portal uses split SHA-256 verifier data and transformed password display
values to discourage casual inspection. These values remain public, answers may
be guessed, and browser progress can be altered. This is not real access control.