---
title: "Phase 4 Walkthrough"
layout: "nnb-content-fragment"
url: "/labs/null-national-bank/content/walkthroughs/phase-04.html"
build:
  list: never
sitemap:
  disable: true
---

# Operation CinderLink, Part 4: Splunk Investigation

Part 4 follows the intrusion into remote execution, PAM credential access, administrative-share tooling, Kerberos ticket reuse, persistence, defense evasion, and archive preparation. Start broad, then narrow to the exact identifiers in the events. Keep Splunk's time picker on **All time** to include the overlap with earlier activity.

## 1. Confirm the phase data

```spl
index="*" dataset_phase=04_CinderLink
```

Inspect the raw event and fields for the endpoint, Windows, syslog, and Zeek sources. Compare events using their UTC timestamps, hosts, accounts, PIDs, logon IDs, and UIDs. Some VPN and network evidence is filtered or outside this phase window.

## 2. Verify the successful VPN session

```spl
index="*" dataset_phase=04_CinderLink ("kavitha.reddy" OR "Credential_Spray")
```

The ground truth reports a spray of **42 attempts against 9 accounts**, with `kavitha.reddy` succeeding after 41 failures. Group the events by source, target account, time, result, and session. Confirm the successful VPN session and follow its next activity. Do not call all nine targets compromised: separate failed attempts from the recorded success.

## 3. Continue the WMI/WinRM chain

```spl
index="*" dataset_phase=04_CinderLink ("0x6d582f9" OR "13072" OR "wmic" OR "nvdial.dll")
```

At **20:00:18 UTC on June 9**, `MN-APP01` records `cmd.exe` PID `13072` under `arjun.menon`; the network logon is from `10.10.10.102` with logon ID `0x6d582f9`. Inspect the complete command and parent/child records. The command IOC calls WMI to create a process using `\\MN-FS01\share\nvdial.dll`. Follow destination-side records to determine which hosts actually ran a process. A truncated process summary does not prove execution on every peer.

## 4. Reconstruct the PAM credential path

```spl
index="*" dataset_phase=04_CinderLink ("MN-PAM01" OR "Failed_Logon" OR "checked-out credential" OR "cached")
```

At **02:00:16 UTC on June 10**, the direct PAM-vault probe fails. The paired syslog summary says the actor instead harvested a checked-out credential from an admin endpoint. Separate the failed vault authentication from the reported credential access. Inspect which endpoint, user/session, and cached item are identified in the raw events, then search for later use of that credential on FS01. A failed vault probe alone is not evidence that the checked-out credential was stolen.

## 5. Trace ADMIN$ staging and execution

```spl
index="*" dataset_phase=04_CinderLink ("nvdutil.exe" OR "ADMIN$" OR "external-threat-actor")
```

At **06:00 UTC on June 10**, the scenario reports tooling staged through `ADMIN$`. On `MN-FS01` at **06:00:12**, inspect PID `14256` running:

```text
\\MN-APP01\ADMIN$\Temp\nvdutil.exe
nvdutil.exe --mode stealth --persist
```

Correlate the UNC image path, file-write and process-create events, identity, parent, and SMB/admin-share logons. The execution command, administrative share, and actor context together are stronger than the filename alone. Ground truth describes execution on two servers; verify the second server with its own event before expanding the scope.

## 6. Correlate the Kerberos hop through the SIEM

```spl
index="*" dataset_phase=04_CinderLink ("0x79f8dc7" OR "0x7533e43" OR "sqlsvc" OR "MN-SIEM01")
```

At **09:59:44 UTC on June 10**, `sqlsvc` logs on to `MN-FS01` from `10.10.10.102` with logon ID `0x79f8dc7`. The next summary describes an eight-minute pass-the-ticket chain. At **10:08:28**, `MN-SIEM01` records a `sqlsvc` logon from `10.10.10.20` with logon ID `0x7533e43`. Compare Kerberos/ticket details, source and destination, session identifiers, and timing on both systems. A successful network logon alone does not prove ticket reuse. Preserve SIEM evidence because it is part of the described chain.

## 7. Inspect scheduled-task persistence

```spl
index="*" dataset_phase=04_CinderLink ("NV-HealthCheck" OR "Scheduled_Task_Created" OR "EncodedCommand")
```

At **13:59:56 UTC on June 10**, `MN-APP01` records creation of task `NV-HealthCheck`. Inspect the task action, author, trigger, enabled state, and execution history. Ground truth identifies an encoded PowerShell action targeting `MN-APP01` and `MN-FS01`, with a weekly Sunday **03:10 IST** trigger. Decode the argument as text offline only; never run it. Search both target hosts and compare actual task records before concluding that each was configured identically.

## 8. Isolate the conspicuous CI cryptominer

```spl
index="*" dataset_phase=04_CinderLink ("xmr-stak" OR "randomx-asia" OR "CI-RUNNER")
```

At **18:00:10 UTC on June 10**, `CI-RUNNER` runs `/opt/runner/xmr-stak` as `unknown-internet-actor` (PID `3946097`) with command `xmr-stak --pool randomx-asia`. Compare EDR process and shell-history evidence. This supports unauthorized or unapproved mining on the runner. Keep it separate from the Windows intrusion unless shared accounts, infrastructure, or process lineage link the activity.

## 9. Investigate the telemetry-tampering attempts

```spl
index="*" dataset_phase=04_CinderLink ("Sysmon config" OR "DNS log retention" OR "tamper protection")
```

The two `MN-DC01` syslog records at **00:00:26 and 00:00:58 UTC on June 11** describe a blocked Sysmon configuration change on two workstations and reduced DNS-log retention on the domain controller. Inspect each record's outcome and target. The evidence supports a blocked change attempt and a retention reduction; it does not establish that Sysmon was disabled or that all DNS evidence was erased.

## 10. Investigate Finance and BoardPapers archive preparation

```spl
index="*" dataset_phase=04_CinderLink ("q3close.7z" OR "QuarterClose" OR "7z.exe")
```

At **03:59:44 UTC on June 11**, `MN-FS01` records PowerShell PID `18968` with this archive command:

```text
7z.exe a -v512m -p 'C:\Windows\Temp\q3close.7z' '\\MN-FS01\Finance\*' '\\MN-FS01\BoardPapers\*'
```

Inspect the full process event, then pivot to file-access and temporary-file records around the same time. The command specifies split 512 MB, password-protected archives from Finance and BoardPapers; ground truth describes those documents being compressed. Verify read events, archive artifacts, and whether any volume was transferred before stating how much data was staged or exfiltrated.

## Conclusion

This phase shows successful VPN access, remote execution, an alternate path to a checked-out PAM credential, administrative-share tooling, a Kerberos hop involving the SIEM, task persistence, a separate miner, telemetry changes, and archive preparation. Separate directly observed events from scenario summaries, and distinguish data preparation from confirmed transfer.
