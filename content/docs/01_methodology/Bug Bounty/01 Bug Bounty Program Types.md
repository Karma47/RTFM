---
title: "Before the Hunt: Bug Bounty Program Types"
date: 2026-12-09
authors:
  - Prasanna
description: "A practical, learning-first overview of VDPs, public and private bug bounties, and vetted red-team platforms."
tags:
  - bug-bounty
  - vulnerability-disclosure
  - security-research
---

My approach to bug bounty is phased, combining learning with experimentation. Before I begin testing, I first look at the platform and the program: what is authorized, which assets are in scope, what testing is allowed, and how reports are handled.

I think of the landscape as **three common program types, plus one related path**. This is a practical way to organize my thinking, not a formal industry taxonomy. A company can run more than one type of program, and the rules always depend on the specific policy.

## Start with authorization and scope

A public-facing asset is not automatically in scope. A program's policy defines what you may test, which methods are allowed, how to report a finding, and when information may be disclosed. Read it before testing, and stop if the scope or authorization is unclear.

The [CISA Vulnerability Disclosure Policy Template](https://www.cisa.gov/resources-tools/resources/vulnerability-disclosure-policy-template) is a useful reference for the kinds of details a clear policy should cover, including authorization, scope, reporting, and safe harbor. Safe-harbor language is not blanket permission: it applies only as described by the policy and to research conducted within its rules.

| Program type | Access | What to expect |
| --- | --- | --- |
| Vulnerability Disclosure Program (VDP) | Usually open to eligible reporters | A defined way to report vulnerabilities; recognition may be offered, but a bounty is not implied. |
| Public bug bounty | Generally open to eligible researchers | Public scope and reward criteria, with more visibility and often more competition. |
| Private bug bounty | Invitation-based | A limited researcher pool; some engagements are time-boxed, while others remain open. |
| Private red-team platform | Screened or vetted access | Curated engagements with platform-specific admission and compensation models. |

## 1. Vulnerability Disclosure Programs

A VDP gives researchers a channel and rules for reporting security issues. It may be a good starting point because the emphasis is on responsible reporting and helping the organization fix a problem—not necessarily on earning a cash reward.

Some programs offer a Hall of Fame, public credit, a thank-you, or other recognition. Others may offer an incentive, but **the name “VDP” alone does not tell you whether it is paid**. Check the policy for reward terms, scope, reporting instructions, and any response-time commitments.

For example, the [AUMOVIO Product Vulnerability Disclosure Program](https://www.aumovio.com/en/company/corporate-governance/product-vulnerability-disclosure-program.html) describes reporting product vulnerabilities and coordinating their assessment and disclosure. Its scope is product-focused; it directs reports about public-facing infrastructure elsewhere. That is a useful reminder to read the scope rather than infer it from the company name.

VDPs can be less crowded than high-profile bounty programs, depending on the organization and how visible the program is. I find them valuable for practicing careful, good-faith research and writing reports that are clear enough to triage.

## 2. Public bug bounty programs

Public bounty programs publish their scope and reward rules for a broad pool of eligible researchers. Rewards vary by program and finding; some also provide recognition or platform reputation.

The trade-off is competition. Well-known assets may already have been tested extensively, and valid findings can be marked as duplicates. Duplicate handling and reward eligibility are program-specific, so do not assume every decision is literally based on a fraction of a second—or that every duplicate earns reputation. Read the rules and focus on accurate, useful reports rather than racing other researchers.

The [Tesla engagement on Bugcrowd](https://bugcrowd.com/engagements/tesla) is an example of a program page to review. Availability, scope, and rewards can change, so use the current program policy as the source of truth. For more background, see [HackerOne's overview of bug bounty programs](https://www.hackerone.com/bug-bounty-programs) and Bugcrowd's [bug bounty program overview](https://www.bugcrowd.com/products/bug-bounty/).

## 3. Private bug bounty programs

Private bounty programs restrict access to invited researchers. Invitations may reflect a platform's selection process, a program's needs, or a researcher's previous work; the criteria vary.

A smaller pool can mean access to programs that are not publicly listed and less direct competition. Some private engagements are time-limited, and some offer higher rewards than public programs—but neither is guaranteed. Reward criteria, scope, and timelines still come from the individual program.

Building a history of accurate, well-written reports can help demonstrate your work, but it does not guarantee an invitation. Keep improving the quality of your research and choose programs that match your skills.

## +1. Vetted private red-team platforms

This is related to bug bounty, but it is not simply another name for an invite-only bounty. Some platforms curate researchers for private security engagements and use a separate application or vetting process. Depending on the platform, that may involve reviewing experience, research, certifications, or technical assessments.

The [Synack Red Team](https://www.synack.com/red-team/) is one example of a platform in this space. Admission, engagement formats, and compensation are platform-specific. Some opportunities may have defined payout structures or additional formats such as on-site work, but those are not universal benefits.

Personally, challenge coins are one of my favorite forms of recognition. They are a memorable badge of participation—not a reason to skip the fundamentals or a benefit every platform offers.

## A learning-first progression

I treat these program types as options, not a guaranteed ladder:

1. **Learn the rules and reporting basics.** Practice in purpose-built labs, and learn to write a concise report with clear impact and reproducible evidence.
2. **Try a VDP.** Get familiar with a real reporting and triage process while staying strictly within the published scope.
3. **Explore public bounties.** Build experience with program rules, reward criteria, and duplicate outcomes.
4. **Earn private invitations over time.** Use consistent, high-quality work to show what you can contribute; invitations are never guaranteed.
5. **Consider vetted platforms when ready.** Review the entry requirements and engagement model before applying.

At every stage, check the current policy for **scope, prohibited tests, safe harbor, report handling, duplicate rules, disclosure terms, and rewards**. The platform is only the starting point; the individual program's rules govern the work.

## References

- [CISA Vulnerability Disclosure Policy Template](https://www.cisa.gov/resources-tools/resources/vulnerability-disclosure-policy-template)
- [AUMOVIO Product Vulnerability Disclosure Program](https://www.aumovio.com/en/company/corporate-governance/product-vulnerability-disclosure-program.html)
- [Bugcrowd Vulnerability Disclosure Programs](https://www.bugcrowd.com/products/vulnerability-disclosure/)
- [Tesla engagement on Bugcrowd](https://bugcrowd.com/engagements/tesla)
- [HackerOne: Bug Bounty Programs](https://www.hackerone.com/bug-bounty-programs)
- [Synack Red Team](https://www.synack.com/red-team/)
