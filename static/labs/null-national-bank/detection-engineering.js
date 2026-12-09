const phases = [
    {
        title: "Supply-Chain Detection",
        situation:
            "The Threat Hunting team traced CinderLink to a compromised vendor build pipeline and a trojanized ERP plug-in. The SOC now needs detections that connect the build evidence to downstream endpoint and network behavior.",
        objective:
            "Build a detection for suspicious software supply-chain activity. Correlate artifact or installer evidence with endpoint execution and network behavior; do not alert on a valid vendor signature or user-agent alone.",
        validation:
            "Test the rule against the clean vendor update and routine IT activity. Record required fields, source gaps, and the evidence an analyst needs to validate an alert.",
        evidence: 'index="*" dataset_phase=01_CinderLink',
        references: [
            {
                label: "Phase 1 hunt walkthrough",
                href: "/labs/null-national-bank/content/walkthroughs/phase-01.html"
            },
            {
                label: "Phase 1 threat intelligence",
                href: "/labs/null-national-bank/content/threat-intel/challenge-01.html"
            }
        ],
        tasks: [
            { prompt: "Which host ran the suspicious vendor build-pipeline command?", answers: ["EXTERNAL-VENDOR-CI"] },
            { prompt: "Which file was named in the injected build update hook?", answers: ["telemetry.toml"] },
            { prompt: "Which installer package is associated with the initial bank deployment?", answers: ["NorthvaleERPSync-4.7.2.msi"] },
            { prompt: "Which bank host received the installer and plug-in file write?", answers: ["MN-APP01"] },
            { prompt: "Which workstation recorded the suspected DLL side-loading event?", answers: ["MN-WS-102"] },
            { prompt: "Which lookalike DNS hostname is an indicator in this phase?", answers: ["4b6e582e7a.update.nullnationalbank.com"] },
            { prompt: "Which destination IP is tied to the first HTTPS C2 connection?", answers: ["198.51.100.140"] },
            { prompt: "Which script host appears in the suspicious execution chain?", answers: ["mshta.exe"] },
            { prompt: "Which DLL is reported in the side-loading evidence?", answers: ["NVUtils.dll"] },
            { prompt: "Which host recorded the separate clean vendor update used as a tuning case?", answers: ["MN-FS01"] }
        ]
    },
    {
        title: "Persistence and Reconnaissance Detection",
        situation:
            "CinderLink's communication shifts to new infrastructure while a vendor-like service and discovery activity appear. A separate helpdesk impersonation also resets an employee's password and MFA.",
        objective:
            "Build detections for persistence, C2 changes, and reconnaissance. Distinguish observed events from the skipped process-access record and mock script indicators that were not executed.",
        validation:
            "Test against normal administrative utilities and the clean activity in the phase. Track host, account, process, and time; document where filtered telemetry prevents a confident conclusion.",
        evidence: 'index="*" dataset_phase=02_CinderLink',
        references: [
            {
                label: "Phase 2 hunt walkthrough",
                href: "/labs/null-national-bank/content/walkthroughs/phase-02.html"
            },
            {
                label: "Phase 2 threat intelligence",
                href: "/labs/null-national-bank/content/threat-intel/challenge-02.html"
            }
        ],
        tasks: [
            { prompt: "Which IP is used by the first continuing C2 route in this phase?", answers: ["103.21.58.19"] },
            { prompt: "Which IP is used for the later redirector handoff?", answers: ["185.220.101.44"] },
            { prompt: "Which full domain is queried for the DNS TXT fallback?", answers: ["e5f2.c8ba19aa77d0.nullnationalbank.com"] },
            { prompt: "What vendor-like service name is reported on MN-APP01?", answers: ["NVAppMonSvc"] },
            { prompt: "Which process is named in the unverified injection claim?", answers: ["svchost.exe"] },
            { prompt: "What is the status of the corresponding Process_Access evidence?", answers: ["skipped"] },
            { prompt: "Which workstation runs the reported Domain Admins and systeminfo reconnaissance?", answers: ["MN-WS-102"] },
            { prompt: "Which privileged group is queried by the reconnaissance command?", answers: ["Domain Admins"] },
            { prompt: "Which LDAP attribute is queried during service-account enumeration?", answers: ["servicePrincipalName"] },
            { prompt: "Which employee is impersonated during the reported helpdesk reset?", answers: ["vikram.patel"] }
        ]
    },
    {
        title: "Identity and Credential Detection",
        situation:
            "The hunt has identified MFA manipulation, credential-access indicators, Kerberos activity, directory-replication rights, rogue OAuth consent, and a slow VPN password spray.",
        objective:
            "Create identity detections that correlate authentication and endpoint context. Separate attempted activity from approved authentication, successful use, and confirmed credential exposure.",
        validation:
            "Test rules against failed attempts and benign authentication. Include account, source, device, outcome, and session pivots; describe filtered sources and evidence that remains unconfirmed.",
        evidence: 'index="*" dataset_phase=03_CinderLink',
        references: [
            {
                label: "Phase 3 hunt walkthrough",
                href: "/labs/null-national-bank/content/walkthroughs/phase-03.html"
            },
            {
                label: "Phase 3 threat intelligence",
                href: "/labs/null-national-bank/content/threat-intel/challenge-03.html"
            }
        ],
        tasks: [
            { prompt: "Which account is targeted by the MFA push storm?", answers: ["rajesh.kumar"] },
            { prompt: "How many MFA pushes are denied before the approval?", answers: ["31"] },
            { prompt: "Which executable is associated with the dump-style process event?", answers: ["winsdkdiag.exe"] },
            { prompt: "Name one service account listed in the RC4 service-ticket requests.", answers: ["erp-svc", "sqlsvc", "backup-svc"] },
            { prompt: "Which encryption-type value is reported for those service-ticket requests?", answers: ["0x17"] },
            { prompt: "Which directory-replication right is reported in the DCSync activity?", answers: ["GetChangesAll"] },
            { prompt: "What is the name of the rogue multi-tenant OAuth application?", answers: ["NVSync Tools"] },
            { prompt: "Which source IP is associated with the anomalous vikram.patel network logon?", answers: ["86.54.12.9"] },
            { prompt: "How many accounts are targeted by the VPN password spray?", answers: ["9", "nine"] },
            { prompt: "Which account succeeds on attempt 42 of the VPN password spray?", answers: ["kavitha.reddy"] }
        ]
    },
    {
        title: "Lateral Movement and Staging Detection",
        situation:
            "The actor moves from remote execution to a harvested credential, administrative-share tooling, and a Kerberos hop involving the SIEM. Archive preparation and unrelated CI-runner mining also appear in the evidence.",
        objective:
            "Correlate remote execution, credential use, administrative-share staging, and ticket activity into detections with useful source and destination context.",
        validation:
            "Validate the cross-host sequence and tune against the unrelated CI-runner miner. Treat summaries and synthetic Kerberos fixtures according to their evidence limitations.",
        evidence: 'index="*" dataset_phase=04_CinderLink',
        references: [
            {
                label: "Phase 4 hunt walkthrough",
                href: "/labs/null-national-bank/content/walkthroughs/phase-04.html"
            },
            {
                label: "Phase 4 threat intelligence",
                href: "/labs/null-national-bank/content/threat-intel/challenge-04.html"
            }
        ],
        tasks: [
            { prompt: "Which remote-management utility appears in the WMI process-creation command?", answers: ["wmic"] },
            { prompt: "Which source IP is associated with the WMI/WinRM network logon?", answers: ["10.10.10.102"] },
            { prompt: "What was the result of the direct PAM-vault probe?", answers: ["failed"] },
            { prompt: "Which Windows administrative share is used to stage the tool?", answers: ["ADMIN$"] },
            { prompt: "Which executable is staged through the administrative share?", answers: ["nvdutil.exe"] },
            { prompt: "Which service account is correlated across the synthetic Kerberos hop sequence?", answers: ["sqlsvc"] },
            { prompt: "Which server records the final correlated Kerberos network logon?", answers: ["MN-SIEM01"] },
            { prompt: "How long is the reported pass-the-ticket hop sequence?", answers: ["8 minutes", "8 min", "eight minutes"] },
            { prompt: "Which host runs the separate CI cryptominer?", answers: ["CI-RUNNER"] },
            { prompt: "What is the filename of the Finance and BoardPapers archive?", answers: ["q3close.7z"] }
        ]
    },
    {
        title: "Egress and Residual Access Detection",
        situation:
            "The final hunt phase includes archive egress, an independent web foothold, persistence and cleanup claims, a staging-only payment script change, and a late service-account logon.",
        objective:
            "Build detections that connect archive preparation to outbound traffic while avoiding unsupported claims about production impact or successful database exfiltration.",
        validation:
            "Test the rule against the distinct web foothold and the synthetic zero-byte database fixture. Preserve the difference between observed events, ground-truth narrative, and unresolved impact.",
        evidence: 'index="*" dataset_phase=05_CinderLink',
        references: [
            {
                label: "Phase 5 hunt walkthrough",
                href: "/labs/null-national-bank/content/walkthroughs/phase-05.html"
            },
            {
                label: "Phase 5 threat intelligence",
                href: "/labs/null-national-bank/content/threat-intel/challenge-05.html"
            }
        ],
        tasks: [
            { prompt: "Which separate host runs the CI cryptominer?", answers: ["CI-RUNNER"] },
            { prompt: "What is the outcome of the reported Sysmon configuration change attempt?", answers: ["blocked"] },
            { prompt: "What archive volume size is specified by the split archive command?", answers: ["512 MB", "512m"] },
            { prompt: "Which host has the separate web-upload foothold?", answers: ["MN-WEB01"] },
            { prompt: "Which workstation makes the connection associated with archive egress?", answers: ["MN-WS-102"] },
            { prompt: "What Zeek UID identifies that outbound connection?", answers: ["CkIF9KbHIHQCX5I0hB"] },
            { prompt: "For approximately how long does the ground-truth scenario describe the low-and-slow transfer?", answers: ["12 hours", "12 hrs", "twelve hours"] },
            { prompt: "In which environment is the payment-page script change recorded?", answers: ["STAGING"] },
            { prompt: "What is the name of the scheduled task found in the persistence evidence?", answers: ["NV-HealthCheck"] },
            { prompt: "Which source IP is associated with the late sqlsvc network logon to MN-DB01?", answers: ["139.162.174.124"] }
        ]
    }
];

const root = document.getElementById("nn-de-portal");

if (root) {
    const challengeNumber = Number(root.dataset.challenge);
    if (
        !Number.isInteger(challengeNumber) ||
        challengeNumber < 1 ||
        challengeNumber > phases.length
    ) {
        throw new Error("Detection Engineering portal has an invalid challenge number.");
    }

    const progressKey = "nn_de_task_completion_v1";
    const huntProgressKey = "nn_task_completion_v5";
    const rawProgress = localStorage.getItem(progressKey);
    const progress = rawProgress === null ? {} : JSON.parse(rawProgress);

    if (!progress || typeof progress !== "object" || Array.isArray(progress)) {
        throw new Error("Detection Engineering portal has invalid saved progress.");
    }

    function completedTasksFor(number) {
        const savedTasks = progress[String(number)] || [];
        if (
            !Array.isArray(savedTasks) ||
            savedTasks.some(
                (taskIndex) =>
                    !Number.isInteger(taskIndex) ||
                    taskIndex < 0 ||
                    taskIndex >= phases[number - 1].tasks.length
            )
        ) {
            throw new Error(
                `Detection Engineering portal has invalid saved tasks for phase ${number}.`
            );
        }

        return Array.from(new Set(savedTasks));
    }

    function phaseIsComplete(number) {
        return completedTasksFor(number).length === phases[number - 1].tasks.length;
    }

    function huntingChallengeIsComplete() {
        const saved = localStorage.getItem(huntProgressKey);
        if (saved === null) {
            return false;
        }

        const huntingProgress = JSON.parse(saved);
        if (
            !huntingProgress ||
            typeof huntingProgress !== "object" ||
            Array.isArray(huntingProgress)
        ) {
            throw new Error("Threat Hunting progress is invalid; clear the saved progress and try again.");
        }

        return [1, 2, 3, 4, 5].every((number) => {
            const tasks = huntingProgress[String(number)];
            if (
                !Array.isArray(tasks) ||
                tasks.some(
                    (taskIndex) =>
                        !Number.isInteger(taskIndex) || taskIndex < 0 || taskIndex >= 10
                )
            ) {
                return false;
            }

            return new Set(tasks).size === 10;
        });
    }

    function phaseIsUnlocked(number) {
        if (number === 1) {
            return huntingChallengeIsComplete();
        }

        return [1, 2, 3, 4].slice(0, number - 1).every(phaseIsComplete);
    }

    function phasePath(number) {
        return `../challenge-${String(number).padStart(2, "0")}/`;
    }

    function normalize(value) {
        return value.trim().toLowerCase().replace(/\s+/g, " ");
    }

    function render() {
        const phase = phases[challengeNumber - 1];
        const unlocked = phaseIsUnlocked(challengeNumber);

        if (!unlocked) {
            const previousLink = challengeNumber === 1
                ? '<a class="nn-button" href="/docs/05_detection/5.1_labs/nullnationalbank/">Return to Threat Hunting</a>'
                : `<a class="nn-button" href="${phasePath(challengeNumber - 1)}">Return to Phase ${challengeNumber - 1}</a>`;
            const lockMessage = challengeNumber === 1
                ? "Complete all five Threat Hunting phases in this browser before starting the Detection Engineering continuation."
                : `Submit all 10 flags in Detection Engineering Phase ${challengeNumber - 1} to unlock this phase.`;
            root.innerHTML = `
                <div class="nn-header">
                    <h2>NULL NATIONAL BANK</h2>
                    <p>Detection Engineering Challenge</p>
                </div>
                <div class="nn-panel">
                    <p class="nn-eyebrow">PHASE ${challengeNumber} / ${phases.length}</p>
                    <h2>${phase.title}</h2>
                    <p>${lockMessage}</p>
                    ${previousLink}
                </div>
            `;
            return;
        }

        const completedTasks = new Set(completedTasksFor(challengeNumber));
        const challengeComplete = completedTasks.size === phase.tasks.length;

        root.innerHTML = `
            <div class="nn-header">
                <h2>NULL NATIONAL BANK</h2>
                <p>Security Operations Centre · Detection Engineering</p>
            </div>
            <div class="nn-panel">
                <p class="nn-eyebrow">CHALLENGE ${challengeNumber} / ${phases.length}</p>
                <h2>${phase.title}</h2>
                <nav class="nn-tabs" aria-label="Detection Engineering phases">
                    ${phases.map((item, index) => {
                        const number = index + 1;
                        const accessible = phaseIsUnlocked(number);
                        return accessible
                            ? `<a class="nn-tab" href="${phasePath(number)}" ${number === challengeNumber ? 'aria-current="page"' : ""}>${number}. ${item.title.split(" ")[0]}${phaseIsComplete(number) ? " ✓" : ""}</a>`
                            : `<span class="nn-tab" aria-disabled="true">${number}. ${item.title.split(" ")[0]}</span>`;
                    }).join("")}
                </nav>
                <section class="nn-brief">
                    <h3>Situation</h3>
                    <p>${phase.situation}</p>
                    <h3>Engineering objective</h3>
                    <p>${phase.objective}</p>
                    <h3>Evidence</h3>
                    <p><code>${phase.evidence}</code></p>
                    <h3>Validation</h3>
                    <p>${phase.validation}</p>
                    <p>${phase.references.map((reference) =>
                        `<a href="${reference.href}">${reference.label}</a>`
                    ).join(" · ")}</p>
                </section>
                <p class="nn-progress" role="status">
                    ${completedTasks.size} / ${phase.tasks.length} flags submitted
                </p>
                <div class="nn-task-list">
                    ${phase.tasks.map((task, index) => {
                        const complete = completedTasks.has(index);
                        return `
                            <section class="nn-task" data-complete="${complete}">
                                <h3>Task ${index + 1}</h3>
                                <p>${task.prompt}</p>
                                ${complete
                                    ? '<p class="nn-message" role="status">Flag validated.</p>'
                                    : `
                                        <form class="nn-task-form" data-task-index="${index}">
                                            <label for="nn-de-flag-${index}">FLAG</label>
                                            <input id="nn-de-flag-${index}" type="text"
                                                autocomplete="off" spellcheck="false" required>
                                            <button type="submit">Submit Flag</button>
                                            <p class="nn-message" id="nn-de-message-${index}"
                                                aria-live="polite"></p>
                                        </form>
                                    `}
                            </section>
                        `;
                    }).join("")}
                </div>
                ${challengeComplete
                    ? `
                        <p class="nn-message" role="status">
                            Phase complete. Review your SPL, positive test, and tuning notes with your instructor.
                        </p>
                        ${challengeNumber < phases.length
                            ? `<a class="nn-button" href="${phasePath(challengeNumber + 1)}">Continue to Phase ${challengeNumber + 1}</a>`
                            : "<p class=\"nn-message\">All five Detection Engineering phases are complete.</p>"}
                    `
                    : ""}
            </div>
        `;

        root.querySelectorAll(".nn-task-form").forEach((form) => {
            form.addEventListener("submit", (event) => {
                event.preventDefault();
                const taskIndex = Number(form.dataset.taskIndex);
                const input = form.querySelector("input");
                const message = form.querySelector(".nn-message");
                const submitted = normalize(input.value);
                const acceptedAnswers = phase.tasks[taskIndex].answers.map(normalize);

                if (!acceptedAnswers.includes(submitted)) {
                    message.textContent = "Incorrect flag. Check the phase evidence and try again.";
                    return;
                }

                const savedTasks = new Set(completedTasksFor(challengeNumber));
                savedTasks.add(taskIndex);
                progress[String(challengeNumber)] = Array.from(savedTasks);
                localStorage.setItem(progressKey, JSON.stringify(progress));
                render();
            });
        });
    }

    render();
}
