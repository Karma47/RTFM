---
title: "Phase 5 Walkthrough"
layout: "nnb-content-fragment"
url: "/labs/null-national-bank/content/walkthroughs/phase-05.html"
build:
  list: never
sitemap:
  disable: true
---

# Operation CinderLink, Part 5: Splunk Investigation

The final phase includes continued archive staging, an independent web foothold, low-and-slow egress, a staging-only payment script change, persistence, and apparent cleanup. Begin with the phase tag and use each event clue to pivot across the relevant source records. Set Splunk's time picker to **All time**; this phase begins on June 10 and overlaps the prior phase.

## 1. Confirm the data and establish your timeline

```spl
index="*" dataset_phase=05_CinderLink
```

Inspect raw events and the available fields. Note the source, UTC timestamp, host, account, process/PID, logon ID, and Zeek UID for each finding. Search around each hit for corroborating events. Treat filtered sensors as evidence gaps, not proof of no activity.

## 2. Identify the separate CI cryptominer

```spl
index="*" dataset_phase=05_CinderLink ("xmr-stak" OR "randomx-asia" OR "CI-RUNNER")
```

At **18:00:20 UTC on June 10**, find `/opt/runner/xmr-stak` on `CI-RUNNER`, running as `unknown-internet-actor` (PID `3348995`) with command `xmr-stak --pool randomx-asia`. Compare the process event with shell history and nearby EDR records. This is unauthorized mining on a neglected runner, but the ground truth treats it as conspicuous concurrent activity, not automatically part of the primary intrusion chain.

## 3. Verify the defense-evasion records

```spl
index="*" dataset_phase=05_CinderLink ("Sysmon config" OR "DNS log retention" OR "log-tampering-attempts")
```

The `MN-DC01` records at **23:59:41 and 23:59:51 UTC on June 10** describe a blocked Sysmon configuration change on two workstations and reduced DNS debug-log retention. Read the outcome and target in each raw event. Conclude that one configuration attempt was blocked and retention was shortened; do not claim Sysmon was disabled or all DNS evidence was deleted.

## 4. Confirm the file-server archive command

```spl
index="*" dataset_phase=05_CinderLink ("q3close.7z" OR "QuarterClose")
```

At **03:59:57 UTC on June 11**, `MN-FS01` records PowerShell PID `8684`, principal `external-threat-actor`, and the command:

```text
7z.exe a -v512m -p 'C:\Windows\Temp\q3close.7z' '\\MN-FS01\Finance\*' '\\MN-FS01\BoardPapers\*'
```

Compare Sysmon and Windows Security process records, then pivot on the PID/logon ID to file reads and archive writes. The command requests split, password-protected archives of sensitive shares; ground truth describes archive creation. Check artifact volumes and file-access results before estimating quantity or claiming transfer.

## 5. Investigate the web upload foothold

```spl
index="*" dataset_phase=05_CinderLink ("web shell" OR "upload" OR "MN-WEB01")
```

At **08:00:01 UTC on June 11**, the `MN-WEB01` event reports a web shell deployed to the portal file-upload endpoint. Pivot from the summary to web access, file-integrity, and endpoint process records. Identify the actual URI, request source/status/timing, file creation, and any web-worker child process from those events. The summary establishes the foothold as a ground-truth lead; claim command execution only if the underlying request/process evidence confirms it. Treat this as a second foothold, not automatically as a consequence of the file-server chain.

## 6. Correlate archive egress with the endpoint

```spl
index="*" dataset_phase=05_CinderLink ("CkIF9KbHIHQCX5I0hB" OR "198.51.100.140" OR "cdn.nullnationalbank.com")
```

At **18:00:02 UTC on June 11**, `MN-WS-102` connects to `198.51.100.140:443`; use Zeek UID `CkIF9KbHIHQCX5I0hB` to match the network and endpoint flow. Inspect the process/account, duration, byte counts, and related DNS/HTTP events. The ground truth describes archive chunks sent as vendor telemetry over roughly 12 hours, just below DLP thresholds. Verify the cadence and volume across the available event window; one connection by itself does not prove 12 hours of transfer or reveal the file contents. ASA visibility is filtered.

## 7. Keep the payment-script change in staging

```spl
index="*" dataset_phase=05_CinderLink ("portal-skimmer-test" OR "STAGING" OR "payment-page")
```

At **00:00:01 UTC on June 12**, the event reports a payment-page script path change in **STAGING** and a new third-party domain reference. Inspect the file path/hash, change record, and deployment environment. Search for corresponding production deployment or customer-facing requests before claiming a live payment skimmer or customer impact. The staging change alone does not establish either.

## 8. Check the scheduled-task persistence evidence

```spl
index="*" dataset_phase=05_CinderLink ("NV-HealthCheck" OR "Scheduled_Task_Created")
```

The timeline records task creation on `MN-APP01` at **08:00:11 UTC on June 12** and on `MN-FS01` at **00:00:17 UTC on June 13**. Open both task records and compare their author, action, trigger, enabled state, and execution history. Ground truth describes four independent persistence channels and says remediation removes only one, leaving three. The two task rows are important evidence, but do not assume they enumerate all four channels; search the phase and prior records for the remaining persistence evidence before assessing eradication.

## 9. Challenge the apparent cleanup on WEB01 and FS01

```spl
index="*" dataset_phase=05_CinderLink ("restores files" OR "rotates visible C2" OR "residual artifacts")
```

The WEB01 record at **23:59:42 UTC on June 12** and FS01 record shortly after midnight on June 13 describe restored files, rotated visible C2, and two residual artifacts left as insurance. Compare these summary records with file-integrity, task, process, and network telemetry before and after the claimed cleanup. Treat the records as evidence of cosmetic cleanup and residual persistence, not proof that the environment was clean or that every artifact is identified.

## 10. Validate the late service-account logon

```spl
index="*" dataset_phase=05_CinderLink ("0x9090b4b" OR "sqlsvc" OR "139.162.174.124")
```

At **23:59:56 UTC on June 12**, `MN-DB01` records a type 3 network logon for `sqlsvc` from `139.162.174.124`, with logon ID `0x9090b4b`. Correlate the Windows Security, endpoint, and DC validation events. Compare source, authentication type, account baseline, and nearby cleanup records. The successful logon is directly observable; establish whether it represents unauthorized use by correlating it with the account's normal service behavior and surrounding evidence.

## Conclusion

The final assessment should keep separate the miner, telemetry changes, file staging, web foothold, outbound transfer, staging-only script change, persistence, cleanup claims, and service-account logon. Ground truth identifies a persistent multi-stage intrusion, but each statement in the incident report should be tied to a specific event or clearly labeled as an inference. Confirm the remaining persistence channels, transfer scope, production deployment status, and residual artifacts before claiming containment.
