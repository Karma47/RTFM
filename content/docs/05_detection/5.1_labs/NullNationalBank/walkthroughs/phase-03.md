---
title: "Phase 3 Walkthrough"
layout: "nnb-content-fragment"
url: "/labs/null-national-bank/content/walkthroughs/phase-03.html"
build:
  list: never
sitemap:
  disable: true
---

# Operation CinderLink, Part 3: Splunk Investigation

Part 3 tracks identity compromise, credential access, directory abuse, cloud consent, VPN access, and remote execution. The phase begins with overlap from the June 6 file-server activity. Set the Splunk time picker to **All time**, start with the phase filter, and correlate events by UTC timestamp, host, account, process/PID, logon ID, and session/network identifiers where present.

## 1. Confirm the data and inspect event fields

```spl
index="*" dataset_phase=03_CinderLink
```

Open representative Windows, endpoint, syslog, VPN, and Zeek events. Use raw event content to confirm field names before relying on extracted fields; the search examples below use distinctive event values so they work across different source formats.

## 2. Revisit the file-server activity at the boundary

```spl
index="*" dataset_phase=03_CinderLink ("0x655975d" OR "arjun.menon" OR "Finance")
```

At **23:59:44 UTC on June 6**, `arjun.menon` logs on to `MN-FS01` from `10.10.10.102`. Compare the related share-enumeration summary with part 2. The ground truth marks the underlying share-mapping events as out of window in this part, so use the overlap and available source evidence; absence here is not evidence that the earlier activity was benign.

## 3. Verify the password/MFA reset and subsequent push approval

```spl
index="*" dataset_phase=03_CinderLink ("vikram.patel" OR "password and MFA reset" OR "rajesh.kumar")
```

First review the repeated `vikram.patel` helpdesk-reset records. Then isolate the separate `rajesh.kumar` MFA event at **20:43:49 UTC on June 7**. The report says 31 denied pushes followed by approval on attempt 32 at **02:14 IST**. Convert IST (UTC+05:30) to UTC before comparing with sign-ins. Correlate source/device and authentication method with any resulting session; a push approval is not, by itself, proof that the attacker obtained a usable session.

## 4. Investigate the credential-dump process

```spl
index="*" dataset_phase=03_CinderLink ("winsdkdiag.exe" OR "lsass.exe" OR "Process_Access")
```

On `MN-WS-101` at **22:00:22 UTC on June 7**, find `C:\Users\rajesh.kumar\AppData\Local\Temp\winsdkdiag.exe -ma` (PID `6664`). Inspect the process parent, account, session, signature/hash, and adjacent process-access events. The source-status table shows visible endpoint, Sysmon, and Windows Security evidence for this storyline. Establish whether the LSASS access and dump behavior are directly recorded. The unusual path and `-ma` argument are strong leads; the filename alone does not prove a successful credential dump.

## 5. Identify the Kerberos service-ticket requests

```spl
index="*" dataset_phase=03_CinderLink ("erp-svc" OR "sqlsvc" OR "backup-svc" OR "0x17")
```

At **01:59:52 UTC on June 8**, the `MN-WS-102` syslog summary reports RC4 (`0x17`) service-ticket requests for `erp-svc`, `sqlsvc`, and `backup-svc`, with ticket-size outliers. Compare the request times, encryption types, SPNs, account, and volume with normal Kerberos use. This supports suspected Kerberoasting; it does not show that a password was cracked or any account was subsequently used.

## 6. Prioritize the directory-replication activity

```spl
index="*" dataset_phase=03_CinderLink ("GetChanges" OR "GetChangesAll" OR "krbtgt")
```

At **05:59:48 UTC on June 8**, the summary describes `GetChanges` and `GetChangesAll` against `MN-DC01`, sourced from `10.10.10.102`, with `krbtgt` among the accounts. This is the strongest lead in this phase. Find the caller and session in the source event, check whether the account was authorized for replication, and validate against domain-controller audit records. State what was directly observed separately from which secrets may have been exposed.

## 7. Review the OAuth app and admin consent

```spl
index="*" dataset_phase=03_CinderLink ("NVSync Tools" OR "multi-tenant" OR "admin-consented")
```

At **10:00:27 UTC on June 8**, the `MN-DC01` record says a rogue multi-tenant OAuth app named `NVSync Tools` was registered and admin-consented using a hijacked session. Inspect the app/client identifier, publisher, tenant setting, consent actor/session, granted permissions, and later token use in the event data. Do not infer the permission scope from the app name; report only permissions confirmed in the records.

## 8. Correlate the token-replay sign-in

```spl
index="*" dataset_phase=03_CinderLink ("0xa35f4f5" OR "86.54.12.9" OR "vikram.patel")
```

At **10:39:40 UTC on June 8**, `vikram.patel` has a network logon on `MN-DC01` from `86.54.12.9`, logon ID `0xa35f4f5`. Compare the token/authentication details with the preceding Chennai session and the report of a Rotterdam sign-in about 40 minutes later. Validate session identifiers, device, authentication method, and whether an interactive sign-in exists. Geography alone is not proof of token replay.

## 9. Measure the slow VPN spray and its successful account

```spl
index="*" dataset_phase=03_CinderLink ("Credential_Spray" OR "kavitha.reddy" OR "VPN01")
```

Review the multi-day sequence as a group rather than searching for a single burst. The ground truth reports **42 attempts against 9 accounts**, with `kavitha.reddy` succeeding on attempt 42 after 41 failures. Separate failed targets from the successful session and follow that session into later activity. The source status lists 41 Zeek rows and filtered ASA rows; use the visible endpoint/syslog data while noting that collection gap.

## 10. Follow the WMI/WinRM execution chain

```spl
index="*" dataset_phase=03_CinderLink ("0x7f26a38" OR "wmic" OR "nvdial.dll" OR "WsmProvHost.exe")
```

At **20:00:21 UTC on June 9**, inspect the `cmd.exe` process on `MN-APP01` and the network logon from `10.10.10.102` under `arjun.menon` (logon ID `0x7f26a38`). The command IOC is:

```text
cmd.exe /c wmic /node:MN-APP01 process call create "\\MN-FS01\share\nvdial.dll"
```

Use the full process event rather than a truncated summary. Follow remote-management parent/child events and destination hosts to determine where process creation is actually recorded. WMI/WinRM are legitimate admin tools; the unusual source/account and linked command chain make this activity suspicious. Do not claim execution on every peer without a corresponding event.

## Conclusion

The evidence chain includes helpdesk/MFA manipulation, suspicious credential access, RC4 service-ticket requests, directory replication activity, OAuth consent, a token-anomalous sign-in, a successful VPN spray attempt, and remote execution. Distinguish targeted accounts, successful authentications, and confirmed credential exposure. Prioritize the DC audit trail and process/session evidence when stating impact.
