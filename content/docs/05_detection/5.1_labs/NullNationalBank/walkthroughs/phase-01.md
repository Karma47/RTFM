---
title: "Phase 1 Walkthrough"
layout: "nnb-content-fragment"
url: "/labs/null-national-bank/content/walkthroughs/phase-01.html"
build:
  list: never
sitemap:
  disable: true
---

# Operation CinderLink, Part 1: Splunk Investigation

Follow the evidence from the vendor build pipeline to endpoint execution and early command-and-control (C2). The searches below use the phase tag to constrain the data set, then pivot on values observed in the events. In Splunk, set the time picker to **All time** before starting; the data is dated June 2025.

## 1. Find the phase data and inspect its fields

Run:

```spl
index="*" dataset_phase=01_CinderLink
```

Confirm that results are present. Open a few events and inspect their raw text and extracted fields. This phase includes endpoint process records, Windows events, syslog, DNS, Zeek connections, and build-runner history. Use the timestamp, host, user, process/PID, command line, and Zeek UID as pivots when those fields are available. Keep events in UTC when comparing sources.

## 2. Start with the vendor build pipeline

Search the build-runner history and process records:

```spl
index="*" dataset_phase=01_CinderLink dataset_format=bash_history
```

```spl
index="*" dataset_phase=01_CinderLink "build-runner"
```

At approximately **2025-06-03 00:59:55 UTC**, inspect the process and parent on `EXTERNAL-VENDOR-CI`. The command-line clue is:

```text
build-runner --pipeline erp-plugin-release --inject-hook telemetry.toml
```

Then find the related syslog record:

```spl
index="*" dataset_phase=01_CinderLink "signed_hash_change"
```

Compare the build command, account, pipeline, signing-certificate subject, and artifact hash in the raw events. The injected build logic plus a changed signed hash is evidence of a compromised release path; a Northvale signing certificate alone does not make the artifact trustworthy. Establish the exact artifact and revision before attributing downstream files to this build.

## 3. Follow the installer to its file write

Use the installer search to locate the endpoint process:

```spl
index="*" dataset_phase=01_CinderLink "msiexec.exe" CommandLine="msiexec.exe /i NorthvaleERPSync-4.7.2.msi /qn ALLUSERS=1"
```

The matching process is on `MN-APP01` at about **08:00:05 UTC on June 3**. Inspect its parent, user, PID, and session details. Now search for the plugin file written by the installer:

```spl
index="*" dataset_phase=01_CinderLink "nvpluginsvc.dll"
```

Correlate the file-write event with the installer by host and time. Compare the DLL's hash and signature with the trusted vendor release, then search the same filename or package on other endpoints. The scenario reports deployment to MN-APP01 and about 40 workstations; verify the endpoint records rather than treating that estimate as a measured count. A signature is provenance, not proof of benign content.

## 4. Check the dormant period

Search for the configuration read:

```spl
index="*" dataset_phase=01_CinderLink "telemetry.toml"
```

The syslog event at **23:59:52 UTC on June 3** describes an off-hours read, about 16 hours after installation. Compare UTC with the recorded local time and host timezone. Next, search the same host and nearby timeline for the DNS and connection events in the following steps. A configuration read is not malicious by itself; its significance comes from the suspicious install and the activity that follows.

## 5. Investigate the lookalike DNS queries

Search both names together:

```spl
index="*" dataset_phase=01_CinderLink ("4b6e582e7a.update.nullnationalbank.com" OR "c81af931.cdn.nullnationalbank.com")
```

The events around **06:00 UTC on June 4** are A-record lookups from `MN-APP01`. Inspect the query type, response, timestamp, and any process attribution available in the endpoint records. Compare the encoded-looking labels and timing with ordinary Northvale DNS activity, then check whether the same host makes the HTTPS connections below. The lookalike names are suspicious indicators; the DNS hits alone do not prove that a process communicated with an attacker.

## 6. Attribute the first HTTPS connection

Search by the Zeek UID and destination:

```spl
index="*" dataset_phase=01_CinderLink ("CKBQJ4kUvLDoKyG74EN" OR "198.51.100.140")
```

At **11:59:45 UTC on June 4**, correlate the Zeek connection to endpoint network/process records using the UID, time, host, and destination. Inspect the initiating process/account, HTTP user-agent, and TLS details. Compare these with the legitimate Northvale updater baseline. A spoofed vendor user-agent is not enough to call traffic legitimate; the matching endpoint process and network session are the key pivots.

## 7. Check the off-target uninstall

Search the MSI uninstall event:

```spl
index="*" dataset_phase=01_CinderLink "msiexec.exe /x {A17C44F2-90B3-4E01-NVSN} /qn"
```

The event is on `MN-WS-109` around **16:00 UTC on June 4**. Compare its package identifier and time with the earlier installation, then check other workstations for the same package and uninstall behavior. The scenario describes off-target machines removing the plugin while bank-joined systems persist. Confirm the contrast across records; one uninstall establishes only what happened on that host.

## 8. Trace the script-host and PowerShell execution

Find the `mshta.exe` process:

```spl
index="*" dataset_phase=01_CinderLink "mshta.exe javascript:eval"
```

At **19:59:32 UTC on June 4**, `MN-APP01` runs the obfuscated `mshta.exe` command under PID `14804`. Inspect its parent and user, then search for the following PowerShell process:

```spl
index="*" dataset_phase=01_CinderLink "powershell.exe" "EncodedCommand"
```

The `mshta.exe` command contains `javascript:eval(unescape('%61%74%6f%62'))`. Decode the URL-escaped string offline to identify the JavaScript function; do not execute the command.

The PowerShell process is PID `14808`, with `-NoProfile -EncodedCommand`. Open the raw event and copy the encoded argument only. Decode it offline in CyberChef, in this order:

1. Apply **From Base64** to the `-EncodedCommand` value.
2. Read the resulting bytes as **UTF-16LE** to reveal the PowerShell text.
3. In that text, extract the value assigned to `$r`. Reverse the characters in `$r`, then decode the resulting Base64 as **UTF-8**.

The decoded second stage is an inert training marker written with `Write-Output`. Do not execute either layer. Use the decoded result to explain what the command would do, and correlate the two PIDs, parent-child relationship, account, and timestamps to establish the observed execution chain. Decoding explains the command's intent; it does not replace the endpoint evidence.

At **20:10 UTC on June 4**, inspect the `SharpHound.exe` process event on `MN-WS-102`. Its `-zipfilename` argument identifies the BloodHound collection archive. Correlate it with the Sysmon 3 LDAP traffic to `MN-DC01`, directory-query records, and SMB/RPC session discovery before drawing conclusions about the collection activity.

## 9. Verify the DLL side-loading event

Search for the DLL and its directory:

```spl
index="*" dataset_phase=01_CinderLink "NVUtils.dll"
```

At about **22:00:07 UTC on June 4**, the `MN-WS-102` event identifies `C:\Program Files\Northvale\Common\NVUtils.dll`. Inspect the associated image-load/process event and pivot to file-write, signature, and hash evidence. The ground truth describes the DLL as unsigned and loaded alongside a signed vendor binary. Confirm that relationship in the records before concluding side-loading; the DLL name or directory alone is not enough.

## 10. Follow the redirector changes

Search both connections and UIDs:

```spl
index="*" dataset_phase=01_CinderLink ("CtTujUYQDPoWqrd3Qd" OR "103.21.58.19" OR "CULzlAfbPNyJVa079b" OR "185.220.101.44")
```

The first connection is to `103.21.58.19:443` at **23:59:35 UTC on June 4**; the later connection is to `185.220.101.44:443` at **21:59:34 UTC on June 5**. Match each Zeek UID to endpoint flows and the responsible process. Compare the timing, TLS fingerprint, and declared updater behavior. This evidence supports a C2 handoff when the endpoint attribution and network details agree. Some ASA and Sysmon records are filtered, so missing rows are visibility gaps, not evidence that no connection occurred.

## 11. Rule out the two red herrings

Search for the routine IT activity and vendor update:

```spl
index="*" dataset_phase=01_CinderLink ("priya.sharma" OR "northvale-vendor")
```

For `priya.sharma`, verify the directory-health check came from managed workstation `MN-WS-103` and matches routine IT context. For `northvale-vendor`, inspect the separate clean update on `MN-FS01`, including its artifact hash and signature. It shares a user-agent with attacker traffic, but user-agent similarity does not link the clean update to C2.

## Conclusion

Build the finding from corroborated steps: build-pipeline injection and changed signed artifact; installer and plugin file write; dormant configuration access; lookalike DNS and attributed HTTPS; target-gating behavior; script-host/PowerShell execution; unsigned DLL side-loading; and redirector changes. Separate directly observed events from conclusions that require hash comparison, endpoint scoping, or incomplete sensor data. The IP addresses are values in this synthetic dataset, not independently validated live threat intelligence.
