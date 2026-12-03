---
title: "Threat Report Content"
layout: "nnb-content-fragment"
url: "/labs/null-national-bank/content/threat-report.html"
build:
  list: never
sitemap:
  disable: true
---

# Operation CinderLink Campaign Threat Report

> **Report ID:** TIR-2026-1203-CL · **Report date:** 2026-12-03 · **Criticality:** High · **TLP:CLEAR**
>
> **Exercise notice:** This report analyzes a fictional, synthetic training scenario. It does not describe a verified real-world incident. The scenario actor labels and indicators are not independently attributed or validated.

<p><a class="nn-button" href="/labs/null-national-bank/cinderlink-campaign-report.json" download>Download the CTI Blueprints JSON report</a> <a class="nn-button" href="/labs/null-national-bank/cinderlink-stix-2.1.json" download>Download the STIX 2.1 bundle</a></p>

## 1. Introduction

Operation CinderLink is a five-phase Null National Bank threat-hunting exercise covering activity from **2025-06-03 through 2025-06-13 UTC**. The campaign narrative begins with a compromised third-party ERP plug-in build and continues through command and control (C2), credential and identity abuse, lateral movement, data staging, and residual access. The phase datasets intentionally overlap at their boundaries; this report consolidates repeated events by timestamp and context.

The primary sources are the five supplied `GROUND_TRUTH.md` files in `01_CinderLink` through `05_CinderLink`. Each source contains analyst-generated scenario conclusions and event-source status information. Additional Windows records explicitly described as synthetic fixtures are treated separately from the primary timeline: they are training indicators, not newly collected host logs, and do not establish that the represented commands or payloads ran.

### 1.1 Objective

Summarize the scenario’s attack path, affected systems, indicators, evidence quality, and response priorities in a form that can be used to reproduce the hunt. Distinguish scenario ground truth from directly described event records, unconfirmed claims, synthetic fixtures, and analyst inference.

### 1.2 Scope

The hunt covers phase datasets `01_CinderLink` through `05_CinderLink`, the associated ground-truth summaries, and the synthetic Windows evidence explicitly called out in those summaries. The separate `06_RemoteLogon_Demo` dataset is out of scope.

## 2. Executive Summary

### 2.1 Overview

The scenario describes an intrusion with **data theft as the likely objective**, beginning in a third-party ERP plug-in build pipeline. A signed but trojanized update was installed on `MN-APP01` and an estimated 40 workstations. After a dormant period, the actor used lookalike DNS and HTTPS C2, a service persistence mechanism, endpoint and directory reconnaissance, helpdesk impersonation, and multiple credential-abuse techniques. WMI/WinRM and administrative shares enabled lateral movement. Finance and BoardPapers data were archived, and the ground truth describes a roughly 12-hour low-and-slow outbound transfer. A separate web-upload foothold and residual persistence are also reported.

The scenario labels the primary actor `external-threat-actor`; **no real-world group attribution is established**. The cryptominer activity on `CI-RUNNER` is explicitly described as conspicuous concurrent noise, not as part of the primary intrusion.

### 2.2 High-Level Attack Path

1. **Supply-chain entry:** Trojanized update logic was inserted into a third-party ERP plug-in build pipeline. A signed `NorthvaleERPSync-4.7.2` update was then reported on `MN-APP01` and approximately 40 workstations; the endpoint count is a scenario estimate.
2. **Execution and C2:** Following about 16 hours of dormancy, the implant queried lookalike domains, began HTTPS beaconing, and later used DNS TXT fallback and redirector infrastructure. An unsigned `NVUtils.dll` was reported in a side-loading event.
3. **Persistence and discovery:** A vendor-like service was installed. The actor enumerated hosts, domain groups, LDAP service accounts, and file shares, while a separate helpdesk impersonation resulted in a reported password and MFA reset.
4. **Credential and identity abuse:** The scenario describes an MFA push storm, credential-dump activity, RC4 service-ticket requests, directory-replication rights activity, rogue OAuth consent, anomalous token use, and a slow VPN password spray. The spray targeted nine accounts and records one success, `kavitha.reddy`, on attempt 42; the other targets should not be assumed compromised.
5. **Lateral movement and staging:** WMI/WinRM, an alternate checked-out credential, and `ADMIN$` staging were used to move between systems. Synthetic Kerberos fixtures correlate `sqlsvc` across a pass-the-ticket sequence that includes `MN-SIEM01`. Finance and BoardPapers data were compressed into split, password-protected archives.
6. **Egress and residual access:** The ground truth describes archive transfer in small chunks over roughly 12 hours, a separate web-shell foothold on `MN-WEB01`, and multiple persistence channels. The payment-page modification is recorded in **STAGING**, not production. Later database fixtures show a schema-only command indicator followed by a zero-byte output and blocked zero-byte transfer; no database contents were dumped or downloaded.

### 2.3 Recommendations

1. **Contain and scope:** Treat the listed hosts and accounts as exercise leads. In a real incident, isolate confirmed affected endpoints, preserve volatile evidence, and search for the same installer, service, task, and administrative-share artifacts across the estate.
2. **Validate the software supply chain:** Preserve build logs and package hashes. Compare the plug-in, signing history, release pipeline, and production copies against a trusted vendor baseline before trusting any signature or replacing software.
3. **Reset identity access safely:** Revoke suspicious sessions and OAuth grants; review MFA registration and helpdesk reset records; rotate affected user and service credentials after confirming dependencies. Investigate directory-replication activity before deciding whether domain-wide secret rotation is warranted; the provided fixtures contain no replicated secret material.
4. **Eradicate persistence and protect monitoring:** Investigate `NVAppMonSvc`, `NV-HealthCheck`, the dormant plug-in configuration, and the reported web foothold. Audit the SIEM and log-retention settings, and verify remediation across all reported persistence channels rather than relying on one cleanup action.
5. **Determine data impact:** Review file-access records, archive artifacts, DLP/network telemetry, and destination records to establish whether sensitive documents left the environment and in what volume. Keep the separately described database event distinct: it records zero bytes sent.
6. **Preserve and validate indicators:** Retain UTC-normalized event records and their source-status context. Validate every IP and domain with current authoritative data before blocking; these are synthetic exercise indicators, and `198.51.100.140` is a documentation-range address.

## 3. Methodology

The investigation was organized as a phased Splunk hunt. Set the search timezone to **UTC**, use a time range that covers the complete exercise, and begin with one phase filter at a time:

```spl
index="*" dataset_phase="01_CinderLink"
| sort 0 _time
```

Repeat with `02_CinderLink` through `05_CinderLink`. Pivot between process, Windows Security, Sysmon, syslog, DNS, VPN, and Zeek evidence using timestamp, host, user, PID, logon ID, process lineage, and Zeek UID. Search representative values from each phase’s timeline, then inspect the raw event and its source-status entry before drawing conclusions.

The process used for each phase was:

1. Establish the phase’s time window and identify the principal host, account, process, and network events.
2. Correlate related records by UTC time, process lineage, account, logon ID, and network identifier; avoid treating a shared user-agent or filename as attribution by itself.
3. Compare the evidence with the phase’s red-herring and source-status sections. A filtered, dropped, delayed, skipped, or out-of-window source is a visibility limitation, not proof that activity did or did not occur.
4. Separate the primary scenario timeline from additional synthetic fixtures. Do not execute record-only commands, decode-and-run placeholders, or treat a synthetic event as newly collected host telemetry.
5. Record what the evidence supports, what remains an inference, and what cannot be established from the supplied data.

Representative pivots include:

```spl
index="*" dataset_phase="01_CinderLink" ("NorthvaleERPSync-4.7.2" OR "NVUtils.dll" OR "103.21.58.19")
index="*" dataset_phase="02_CinderLink" ("NVAppMonSvc" OR "Finance" OR "e5f2.c8ba19aa77d0.nullnationalbank.com")
index="*" dataset_phase="03_CinderLink" ("winsdkdiag.exe" OR "GetChangesAll" OR "Credential_Spray")
index="*" dataset_phase="04_CinderLink" ("sqlsvc" OR "ADMIN$" OR "q3close.7z")
index="*" dataset_phase="05_CinderLink" ("CkIF9KbHIHQCX5I0hB" OR "STAGING" OR "139.162.174.124")
```

## 4. Hunt Narrative

### Phase 1 — Supply-Chain Compromise and Initial C2

The phase 1 ground truth describes injected update logic on `EXTERNAL-VENDOR-CI`, followed by installation of the signed ERP plug-in on `MN-APP01` and an estimated 40 workstations. The package’s signature alone is not proof of integrity. An off-hours configuration read precedes lookalike DNS queries and HTTPS activity. The process chain later includes `mshta.exe` and PowerShell, and the scenario reports an unsigned `NVUtils.dll` side-loading event. C2 then transitions through redirector infrastructure, including `103.21.58.19:443` and `185.220.101.44:443`. [01_CinderLink]

The phase also contains benign routine IT directory activity and a legitimate vendor update. The clean update shares a user-agent with attacker traffic, so hash, host, and process context are needed to distinguish it. The additional `SharpHound.exe` fixture is explicitly record-only: its archive is zero bytes and contains no collected directory data.

### Phase 2 — Persistence and Reconnaissance

The phase 2 ground truth follows the C2 handoff into DNS TXT fallback, reports a vendor-like persistence service (`NVAppMonSvc`), and describes workstation, domain, subnet, LDAP, and SMB share reconnaissance. A helpdesk caller impersonating `vikram.patel` is reported to have obtained a password and MFA reset. [02_CinderLink]

The synthetic `PowerUp.ps1` and `Meerkat.ps1` indicators are tied to a mock request from reserved `lab-repo.nbk.example`; the fixture says the download and script executions were **not run**. Likewise, the `net.exe use` share-mapping command is a record-only indicator associated with sanitized training inventory data.

One syslog summary claims in-memory injection into `svchost.exe`, but the corresponding `Process_Access` event is explicitly skipped because there was no live source process. Treat the injection claim as an unverified scenario lead, not direct process-access evidence.

### Phase 3 — Credential and Identity Abuse

The phase 3 ground truth describes the helpdesk reset’s aftermath, an MFA push storm against `rajesh.kumar`, credential-dump activity using `winsdkdiag.exe`, RC4 service-ticket requests, directory-replication rights activity, rogue OAuth consent, anomalous token use, and a slow VPN spray. The spray’s stated total is 42 attempts across nine accounts, with `kavitha.reddy` succeeding on attempt 42. A WMI/WinRM chain from `arjun.menon`’s workstation is reported on `MN-APP01`. [03_CinderLink]

Additional Security-event fixtures provide context for the RC4 request, replication-rights audit records, and a simulated pass-the-hash indicator. The fixtures omit ticket, hash, and replication contents; they do not establish that those secrets were extracted or that a hash was submitted. Some VPN and network sources are filtered, so assess the spray using the available records and source-status table.

### Phase 4 — Lateral Movement, Ticket Reuse, and Staging

The phase 4 ground truth describes the WMI/WinRM chain, a failed direct PAM-vault probe followed by reported use of a checked-out credential, `ADMIN$` staging of `nvdutil.exe`, an eight-minute `sqlsvc` Kerberos hop chain, scheduled-task persistence, a separate CI-runner cryptominer, blocked telemetry-tampering attempts, and archive preparation on `MN-FS01`. [04_CinderLink]

Synthetic Windows fixtures correlate TGT and CIFS service-ticket requests, Kerberos network logons, share access, renewal, and a later logon on `MN-SIEM01`. They support the stated account/source/destination sequence, but ticket contents are omitted. Preserve the SIEM records as part of the exercise’s described chain. The cryptominer is explicitly classified as unrelated concurrent noise.

### Phase 5 — Egress and Residual Access

The phase 5 ground truth describes split, password-protected archive preparation; a separate web-upload foothold on `MN-WEB01`; a roughly 12-hour low-and-slow transfer associated with `MN-WS-102`; a payment-page change in STAGING; persistence and cosmetic cleanup; and a late `sqlsvc` network logon to `MN-DB01`. It does not establish a production payment-page change. [05_CinderLink]

The additional synthetic fixtures are deliberately non-operational. They record a timestamp-test file, the `CV Upload` IIS application-pool command line, file indicators for a redacted non-operational decryption stage, process-tampering and detection indicators without launching a simulated child, and a schema-only database command followed by zero-byte output and a blocked transfer of zero bytes. No payload, process injection, security-control change, database dump, or transfer was executed by those fixtures.

## 5. Findings

### 5.1 Key Timeline (UTC)

| Timestamp | System / account | Finding |
|---|---|---|
| 2025-06-03 00:59:55 | `EXTERNAL-VENDOR-CI` | Build-runner command associated with the ERP plug-in pipeline and injected update hook. |
| 2025-06-03 08:00:05 | `MN-APP01` | `NorthvaleERPSync-4.7.2.msi` installation; ground truth reports deployment to `MN-APP01` and approximately 40 workstations. |
| 2025-06-03 23:59:52 | `MN-APP01` | Off-hours configuration read during the described dormant period. |
| 2025-06-04 06:00:04–06:00:07 | `MN-APP01` | Lookalike DNS queries to `4b6e582e7a.update.nullnationalbank.com` and `c81af931.cdn.nullnationalbank.com`. |
| 2025-06-04 11:59:45 | `MN-APP01` | HTTPS connection to `198.51.100.140:443` (Zeek UID `CKBQJ4kUvLDoKyG74EN`). This is a documentation-range address in the exercise. |
| 2025-06-04 19:59–20:00 | `MN-APP01` | `mshta.exe`/PowerShell execution chain reported by the ground truth. |
| 2025-06-04 20:10 | `MN-WS-102` | Synthetic, record-only directory-collection indicator; output archive is zero bytes, with no collected directory data. |
| 2025-06-04 22:00:07 | `MN-WS-102` | Unsigned `NVUtils.dll` reported in a side-loading event. |
| 2025-06-04 23:59:35 | `MN-APP01` | Connection to `103.21.58.19:443`, followed by a later redirector connection to `185.220.101.44:443` on June 5. |
| 2025-06-06 03:59:34 | `MN-APP01` | DNS TXT query to `e5f2.c8ba19aa77d0.nullnationalbank.com`. |
| 2025-06-06 08:00:20–08:00:21 | `MN-APP01` | Injection appears in a summary, but the associated `Process_Access` event is skipped; direct access evidence is absent. |
| 2025-06-06 11:59:42 | `MN-APP01` | Installation of service `NVAppMonSvc`. |
| 2025-06-06 15:59–16:00 | `MN-WS-102` | Mock download and script indicators for `PowerUp.ps1`/`Meerkat.ps1`; synthetic fixture states none were run. |
| 2025-06-07 00:00:22–00:00:23 | `MN-FS01` / `arjun.menon` | Network logon and share-enumeration summary for Finance, BoardPapers, and IT. |
| 2025-06-07 12:00:17–12:00:37 | `MN-DC01` | Helpdesk impersonation and password/MFA reset reported for `vikram.patel`. |
| 2025-06-07 20:43:49 | `MN-DC01` | MFA push-storm summary for `rajesh.kumar`; ground truth reports 31 denials followed by approval on attempt 32. |
| 2025-06-07 22:00:22 | `MN-WS-101` | `winsdkdiag.exe -ma` process associated with credential-dump activity. |
| 2025-06-08 01:59–05:59 | `MN-WS-102` / `MN-DC01` | RC4 service-ticket requests and directory-replication-rights activity reported; no ticket or replicated secret contents are provided. |
| 2025-06-08 10:00–13:59 | `MN-DC01` / `VPN01` | Rogue OAuth app and anomalous token activity reported; slow VPN spray culminates in one stated success, `kavitha.reddy`, on attempt 42. |
| 2025-06-09 20:00 | `MN-APP01` | WMI/WinRM remote-execution chain associated with `arjun.menon`; do not infer execution on every peer without host evidence. |
| 2025-06-10 02:00–06:00 | `MN-PAM01` / `MN-FS01` | Failed PAM-vault probe, then reported alternate checked-out credential access and `ADMIN$` tooling stage. |
| 2025-06-10 09:59–10:08 | `MN-FS01` / `MN-SIEM01` | Synthetic Kerberos fixtures correlate `sqlsvc` across the eight-minute ticket-hop sequence. |
| 2025-06-11 03:59:44 | `MN-FS01` | PowerShell-associated split, password-protected archive preparation using `q3close.7z`. |
| 2025-06-11 08:00 | `MN-WEB01` | Ground truth reports an independent web-upload foothold; the supplied evidence does not establish its exact URI. |
| 2025-06-11 18:00–2025-06-12 06:00 (approx.) | `MN-WS-102` | Ground truth describes low-and-slow archive egress over roughly 12 hours. The supplied records do not establish exact transferred contents or total bytes. |
| 2025-06-12 00:00 | `MN-WEB01` | Payment-page script change recorded in STAGING only. |
| 2025-06-12 07:55–12:00 | `MN-APP01` / `MN-DB01` | Synthetic process-tampering indicators did not launch a child; schema-only DB indicator ended in zero-byte output and blocked zero-byte transfer. |
| 2025-06-12 23:59–2025-06-13 00:00 | `MN-DB01` / `MN-FS01` | Late `sqlsvc` logon and residual/cosmetic-cleanup summaries; persistence eradication is not established. |

### 5.2 Impact and Confidence

- **Systems:** The scenario names the vendor build host, `MN-APP01`, workstations including `MN-WS-101`, `MN-WS-102`, and `MN-WS-109`, `MN-DC01`, `MN-FS01`, `MN-PAM01`, `MN-SIEM01`, `MN-WEB01`, `MN-DB01`, `VPN01`, and `CI-RUNNER`. Scope beyond explicitly named systems requires validation.
- **Accounts:** The scenario associates activity with `arjun.menon`, `vikram.patel`, `rajesh.kumar`, `kavitha.reddy`, `sqlsvc`, and the placeholder labels `external-threat-actor` and `unknown-internet-actor`. A password-spray target is not necessarily a compromised account; the ground truth identifies one successful spray account.
- **Data:** Finance and BoardPapers archives are described as prepared and transferred. The amount and exact contents are not established in the supplied report sources. No database contents were dumped or downloaded; the associated synthetic transfer records show zero bytes.
- **Persistence:** Service, scheduled-task, plug-in configuration, and web-upload persistence are reported. The ground truth states that multiple channels remain after a single remediation wave, but it does not fully enumerate all four channels.
- **Confidence:** High that these are the scenario’s stated events; moderate for conclusions inferred from summaries or incomplete source visibility; none for attribution to a real threat group. The indicators must not be treated as independently validated live infrastructure.

## 6. Conclusion

The exercise presents a multi-stage intrusion path from a trojanized software update to credential abuse, lateral movement, archive staging, and a separate web foothold. The strongest response priorities are supply-chain validation, identity containment, complete persistence scoping, protection of monitoring systems, and evidence-based determination of what data left the environment.

Impact statements should preserve the distinction between the ground truth’s archive-egress narrative and the separate synthetic database fixture that sent zero bytes. Similarly, memory-injection claims, authentication-material exposure, production payment-page impact, and specific web-shell execution remain unproven by the supplied evidence. No real-world actor attribution or live IOC blocking recommendation is made in this report.

## 7. Appendix

### 7.1 Network Indicators

| Indicator | Reported context | Handling |
|---|---|---|
| `103.21.58.19:443` | First-tier C2 connection in phases 1–2. | Synthetic scenario value; validate before any block. |
| `185.220.101.44:443` | Later redirector connection; ground truth notes a TLS-baseline mismatch. | Synthetic scenario value; validate before any block. |
| `198.51.100.140:443` | Connection and egress destination in phase records. | `198.51.100.0/24` is TEST-NET-2 documentation space; not a live block target. |
| `4b6e582e7a.update.nullnationalbank.com` | Lookalike DNS query in phase 1. | Exercise indicator; validate before use. |
| `c81af931.cdn.nullnationalbank.com` | Lookalike DNS query in phase 1. | Exercise indicator; validate before use. |
| `e5f2.c8ba19aa77d0.nullnationalbank.com` | DNS TXT fallback query in phase 2. | Exercise indicator; validate before use. |
| `cdn.nullnationalbank.com` | Scenario narrative associates the domain with archive egress. | No exact transfer volume or content is provided. |
| `86.54.12.9` | Source of an anomalous `vikram.patel` network logon in phase 3. | Source indicator, not independently attributed C2. |
| `139.162.174.124` | Source of a late `sqlsvc` network logon to `MN-DB01`. | Source indicator, not independently attributed C2. |
| `10.10.10.102` | Internal source workstation associated with `arjun.menon` and remote execution. | Internal pivot (`MN-WS-102`); do not treat as an external block target. |

The reserved `lab-repo.nbk.example` endpoint appears only in a mock download fixture that was not run and is **not** included as a malicious IOC. Zeek UIDs are event-correlation values, not standalone network IOCs.

### 7.2 Host and System Artifacts

| Artifact | Reported context |
|---|---|
| `NorthvaleERPSync-4.7.2.msi` | Signed ERP installer described as trojanized; no hash is supplied. |
| `telemetry.toml` | File named in the vendor build’s injected update-hook command. |
| `C:\Program Files\Northvale\Common\NVUtils.dll` | Unsigned DLL reported in a side-loading event on `MN-WS-102`. |
| `C:\ProgramData\Northvale\NVAppMonSvc.exe` | Binary path associated with service `NVAppMonSvc` on `MN-APP01`. |
| `C:\Users\rajesh.kumar\AppData\Local\Temp\winsdkdiag.exe` | Renamed dual-use tool associated with credential-dump activity on `MN-WS-101`. |
| `\\MN-FS01\share\nvdial.dll` | DLL path referenced in the WMI process-creation indicator; confirm destination-side execution before scoping impact. |
| `\\MN-APP01\ADMIN$\Temp\nvdutil.exe` | Tool staged through `ADMIN$` and run with stealth/persistence arguments in the scenario. |
| `NV-HealthCheck` | Scheduled task name reported on app/file servers; inspect task action and execution history. |
| `C:\Windows\Temp\q3close.7z` | Split, password-protected archive path reported for Finance and BoardPapers data. |

No file hashes, CVEs, malware samples, or executable detection signatures were supplied. The separate `xmr-stak` activity is categorized by the ground truth as unrelated concurrent noise, not a primary-campaign artifact.

### 7.3 MITRE ATT&CK Mapping

| Tactic | Technique | Evidence and qualification |
|---|---|---|
| Initial Access | T1195.002 — Compromise Software Supply Chain | Trojanized ERP plug-in build and signed update are described in the phase 1 ground truth. |
| Command and Control | T1071.001 — Web Protocols; T1071.004 — DNS | HTTPS beaconing and DNS TXT fallback are described; these are exercise indicators. |
| Execution | T1059.001 — PowerShell | PowerShell process activity appears in the phase 1 timeline. |
| Defense Evasion | T1574.002 — DLL Side-Loading | Unsigned `NVUtils.dll` is reported alongside a signed vendor binary. |
| Persistence | T1543.003 — Windows Service; T1053.005 — Scheduled Task | `NVAppMonSvc` and `NV-HealthCheck` are named in the ground truth. |
| Discovery | T1087.002 — Domain Account; T1135 — Network Share Discovery | Domain, LDAP/SPN, subnet, and share enumeration are described. |
| Credential Access | T1110.003 — Password Spraying; T1621 — MFA Request Generation; T1003.001 — LSASS Memory; T1558.003 — Kerberoasting; T1003.006 — DCSync | These are scenario behaviors. Ticket and replication contents are absent; no secret extraction is asserted here. |
| Lateral Movement | T1047 — Windows Management Instrumentation; T1021.002 — SMB/Windows Admin Shares; T1550.003 — Pass the Ticket | WMI/WinRM and `ADMIN$` appear in the primary narrative; the ticket chain is additionally correlated by synthetic fixtures. |
| Collection | T1560.001 — Archive via Utility | Ground truth reports split archive preparation on `MN-FS01`. |
| Exfiltration | T1041 — Exfiltration Over C2 Channel | The ground truth describes low-and-slow archive egress; exact content and volume remain unknown. |
| Persistence | T1505.003 — Web Shell | A separate web-upload foothold is reported on `MN-WEB01`; URI and execution details are not supplied. |

Mappings describe the scenario’s reported behavior, not a real-world attribution or an independent validation of each technique. In particular, the `svchost.exe` injection claim lacks emitted `Process_Access` evidence, and the phase 5 process-tampering fixtures did not launch a simulated child.

### 7.4 Attack Tree

The tree below visualizes the primary path and separately reported web foothold represented by the Campaign Report JSON. Technique identifiers correspond to its ATT&CK mapping; solid arrows show the reported primary sequence, while the dashed branch marks a separate foothold.

![CinderLink attack tree showing the reported supply-chain foothold, identity abuse, lateral movement, archive staging, egress, and separate web foothold](/labs/null-national-bank/cinderlink-attack-tree.svg)

The diagram summarizes exercise ground truth, not a verified real-world intrusion. Synthetic Windows fixtures are training indicators, ticket contents and exact archive-transfer volume are unknown, and the database fixture records zero bytes sent.

### 7.5 Source References

- [MITRE CTI Blueprints — Campaign Report](https://center-for-threat-informed-defense.github.io/cti-blueprints/) — report structure and JSON format.
- [MITRE ATT&CK](https://attack.mitre.org/) — technique names and identifiers.
