---
title: "Phase 2 Walkthrough"
layout: "nnb-content-fragment"
url: "/labs/null-national-bank/content/walkthroughs/phase-02.html"
build:
  list: never
sitemap:
  disable: true
---

# Operation CinderLink, Part 2: Splunk Investigation

Part 2 follows the continuing C2 activity into service persistence, reconnaissance, and social engineering. Start with the phase filter, then use each distinctive value to locate an event and pivot across its host, timestamp, process, account, or network identifier. Set Splunk's time picker to **All time** first so that the overlapping phase boundaries are not clipped.

## 1. Confirm the phase data

```spl
index="*" dataset_phase=02_CinderLink
```

Open representative results and inspect the raw event and available fields. This part includes endpoint and Windows events, syslog summaries, and Zeek/network events. Keep timestamps in UTC and treat filtered sensor records as missing visibility, not proof of no activity.

## 2. Continue the first C2 route

Search the connection UID and address:

```spl
index="*" dataset_phase=02_CinderLink ("CzkSdA1jVir3rolaTd" OR "103.21.58.19")
```

At **00:00:24 UTC on June 5**, `MN-APP01` connects to `103.21.58.19:443`. Match the Zeek UID to the endpoint flow and identify its process/account. Compare this with the part 1 connection to the same address. This is the first route in the continuing C2 chain; attribution depends on the endpoint/network join, not the address alone.

## 3. Identify the redirector handoff

```spl
index="*" dataset_phase=02_CinderLink ("CIT6Z41E9ScfkLVAZ1" OR "185.220.101.44")
```

The **21:59:46 UTC** connection on June 5 is to `185.220.101.44:443`. Compare its TLS fingerprint and process attribution with the earlier updater-like traffic and the previous connection. The ground truth describes a move to second-tier infrastructure and a TLS mismatch. Use the actual network fields to validate those differences; don't treat a user-agent match as proof of a vendor update.

## 4. Find the DNS TXT fallback

```spl
index="*" dataset_phase=02_CinderLink "e5f2.c8ba19aa77d0.nullnationalbank.com"
```

The TXT query occurs at **03:59:34 UTC on June 6** from `MN-APP01`. Inspect the DNS event's record type, response, and timing, then correlate with nearby endpoint activity and the egress-filter change referenced by the scenario. The query supports a shift to DNS as a communication channel. Verify the record contents/size in the available DNS event; the filtered ASA record cannot establish that other egress was absent.

## 5. Handle the process-injection claim carefully

Search for the target process and the syslog summary:

```spl
index="*" dataset_phase=02_CinderLink ("svchost.exe" OR "injected into service host")
```

The **08:00:20 UTC June 6** Process_Access entry is explicitly **skipped** because there was no live source process; it emitted no process-access evidence for `svchost.exe`. The adjacent raw/syslog summary describes an implant in a service host without a disk artifact. Do not write that Splunk directly observed injection. Record this as a scenario lead requiring independent memory or EDR process evidence.

## 6. Examine the vendor-like persistence service

```spl
index="*" dataset_phase=02_CinderLink ("NVAppMonSvc" OR "C:\\ProgramData\\Northvale\\NVAppMonSvc.exe")
```

At **11:59:42 UTC on June 6**, the event reports service `NVAppMonSvc` installed with binary path `C:\ProgramData\Northvale\NVAppMonSvc.exe`. Inspect the service-install record, account, binary signature/hash, parent process, and service configuration. Compare them with an approved Northvale monitor. The vendor-style name and path are not proof that this is a legitimate service.

## 7. Investigate host and domain reconnaissance

Search for the two process commands:

```spl
index="*" dataset_phase=02_CinderLink ("net group" OR "systeminfo.exe")
```

On `MN-WS-102` around **15:59 UTC on June 6**, the ground truth identifies:

```text
net group "Domain Admins" /domain
systeminfo
```

Inspect parent process, account/session, and nearby activity. These are native administrative utilities; their sequence, source host, and context make them suspicious, not their names alone.

## 8. Review the low-rate subnet sweep

```spl
index="*" dataset_phase=02_CinderLink "10.10.10"
```

Pivot from the `MN-WS-102` endpoint/network event to Zeek and available endpoint flow records. Check the destination spread and cadence for ARP/ICMP discovery across the internal subnet. Compare with approved inventory and scanning activity. The ground truth describes a slow sweep, but some network sensor records are filtered; state which probes are actually visible.

## 9. Confirm LDAP enumeration without claiming ticket cracking

```spl
index="*" dataset_phase=02_CinderLink ("CyGbSeVsBsG5YRYNHY" OR "10.10.10.10:389" OR "servicePrincipalName")
```

At **20:00:20 UTC on June 6**, `MN-WS-102` connects to the domain controller on LDAP port 389. Inspect the connection and the related query event for the OU walk and SPN query. This is evidence of service-account enumeration and target-list building. It does not show that Kerberos service tickets were requested or that a password was cracked; look for ticket activity in the next phase.

## 10. Scope the SMB share enumeration

```spl
index="*" dataset_phase=02_CinderLink ("0x7bda8d0" OR "arjun.menon" OR "Finance")
```

At **00:00:22 UTC on June 7**, `arjun.menon` logs on to `MN-FS01` from `10.10.10.102` with logon ID `0x7bda8d0`. Follow the logon into share events for Finance, BoardPapers, and IT. The ground truth describes human-paced directory enumeration and dwelling on Finance paths. Confirm whether file-read or copy events exist before calling this collection or exfiltration.

## 11. Investigate the helpdesk impersonation

```spl
index="*" dataset_phase=02_CinderLink ("vikram.patel" OR "lost phone" OR "password and MFA reset")
```

The `MN-DC01` syslog records at **12:00:17 and 12:00:37 UTC on June 7** describe a caller posing as `vikram.patel` and obtaining a password and MFA reset. Compare both records and look for the subsequent authentication/session events for the account. The records support a social-engineering reset event; establish the reset's authorization and link later account use before concluding who controlled the resulting session.

## Conclusion

The sequence in this phase is C2 rerouting and DNS fallback, service persistence, workstation/domain discovery, share enumeration, and a helpdesk reset. The injection story has no direct Process_Access evidence in this data. Distinguish the confirmed queries, process/service events, and logon from scenario-level assertions or inferences; don't overstate what the skipped or filtered records show.
