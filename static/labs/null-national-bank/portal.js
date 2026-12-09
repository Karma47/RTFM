async function sha256Hex(value) {
    if (!globalThis.crypto?.subtle || typeof TextEncoder === "undefined") {
        throw new Error("The Web Crypto API is unavailable.");
    }

    const bytes = new TextEncoder().encode(value);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0")
    ).join("");
}

const verifierBasePath = "/labs/null-national-bank/";
const passwordMask = 0x5a;
const reportContentPath = "/labs/null-national-bank/content/threat-report.html";
const threatIntelContentBasePath = "/labs/null-national-bank/content/threat-intel/";

async function loadStaticContent(path, label) {
    const response = await fetch(path, { cache: "no-cache" });
    if (!response.ok) {
        throw new Error(`${label} failed to load (HTTP ${response.status}).`);
    }

    const content = await response.text();
    if (!content.trim()) {
        throw new Error(`${label} is empty.`);
    }

    return content;
}

function weave(first, second) {
    if (!Array.isArray(first) || !Array.isArray(second) || Math.abs(first.length - second.length) > 1) {
        throw new Error("Challenge verifier data has invalid fragments.");
    }

    const result = [];
    for (let index = 0; index < Math.max(first.length, second.length); index++) {
        if (index < first.length) {
            result.push(first[index]);
        }
        if (index < second.length) {
            result.push(second[index]);
        }
    }

    return result;
}

function joinHash(first, second) {
    if (typeof first !== "string" || typeof second !== "string") {
        throw new Error("Challenge verifier data has an invalid hash fragment.");
    }

    return weave([...first], [...second]).join("");
}

function joinHashes(first, second) {
    const firstHashes = Array.isArray(first) ? first : [first];
    const secondHashes = Array.isArray(second) ? second : [second];
    if (
        firstHashes.length === 0 ||
        firstHashes.length !== secondHashes.length ||
        !firstHashes.every(
            (value) => typeof value === "string" && /^[0-9a-f]{32}$/.test(value)
        ) ||
        !secondHashes.every(
            (value) => typeof value === "string" && /^[0-9a-f]{32}$/.test(value)
        )
    ) {
        throw new Error("Challenge verifier data has invalid answer hashes.");
    }

    return firstHashes.map((value, index) => joinHash(value, secondHashes[index]));
}

function validateVerifierParts(first, second) {
    if (
        first?.version !== 1 ||
        second?.version !== 1 ||
        !Array.isArray(first.entries) ||
        !Array.isArray(second.entries) ||
        first.entries.length !== challenges.length ||
        second.entries.length !== challenges.length
    ) {
        throw new Error("Challenge verifier assets have an unsupported format.");
    }

    challenges.forEach((challenge, challengeIndex) => {
        const firstEntry = first.entries[challengeIndex];
        const secondEntry = second.entries[challengeIndex];
        if (
            !firstEntry ||
            !secondEntry ||
            !/^[0-9a-f]{32}$/.test(firstEntry.p) ||
            !/^[0-9a-f]{32}$/.test(secondEntry.p) ||
            !Array.isArray(firstEntry.r) ||
            !Array.isArray(secondEntry.r) ||
            !firstEntry.r.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255) ||
            !secondEntry.r.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255) ||
            !Array.isArray(firstEntry.f) ||
            !Array.isArray(secondEntry.f) ||
            firstEntry.f.length !== challenge.tasks.length ||
            secondEntry.f.length !== challenge.tasks.length
        ) {
            throw new Error(`Challenge verifier data is invalid for challenge ${challengeIndex + 1}.`);
        }

        firstEntry.f.forEach((fragments, taskIndex) => {
            const hashes = joinHashes(fragments, secondEntry.f[taskIndex]);
            if (!hashes.every((hash) => /^[0-9a-f]{64}$/.test(hash))) {
                throw new Error(
                    `Challenge verifier data is invalid for challenge ${challengeIndex + 1}, task ${taskIndex + 1}.`
                );
            }
        });

        weave(firstEntry.r, secondEntry.r);
    });

    if (
        !first.report ||
        !second.report ||
        !/^[0-9a-f]{32}$/.test(first.report.p) ||
        !/^[0-9a-f]{32}$/.test(second.report.p) ||
        !Array.isArray(first.report.r) ||
        !Array.isArray(second.report.r) ||
        !first.report.r.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255) ||
        !second.report.r.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255)
    ) {
        throw new Error("Report verifier data has an invalid format.");
    }

    weave(first.report.r, second.report.r);
}

async function loadVerifierParts() {
    const responses = await Promise.all([
        fetch(`${verifierBasePath}verifier-a.json`, { cache: "no-store" }),
        fetch(`${verifierBasePath}verifier-b.json`, { cache: "no-store" })
    ]);

    if (responses.some((response) => !response.ok)) {
        throw new Error("A challenge verifier asset could not be loaded.");
    }

    const [first, second] = await Promise.all(responses.map((response) => response.json()));
    validateVerifierParts(first, second);
    return [first, second];
}

function revealPassword(first, second, challengeNumber) {
    if (typeof TextDecoder === "undefined") {
        throw new Error("Password display is unavailable in this browser.");
    }

    const encoded = weave(
        first.entries[challengeNumber - 1].r,
        second.entries[challengeNumber - 1].r
    );
    const bytes = encoded.map((byte) => byte ^ passwordMask);
    return new TextDecoder().decode(new Uint8Array(bytes));
}

function revealReportPassword(first, second) {
    if (typeof TextDecoder === "undefined") {
        throw new Error("Report password display is unavailable in this browser.");
    }

    const encoded = weave(first.report.r, second.report.r);
    const bytes = encoded.map((byte) => byte ^ passwordMask);
    return new TextDecoder().decode(new Uint8Array(bytes));
}

function drawPassword(canvas, password) {
    const context = canvas.getContext("2d");
    if (!context) {
        canvas.replaceWith(document.createTextNode("Password display is unavailable."));
        return;
    }

    const font = "17.6px monospace";
    context.font = font;
    canvas.width = Math.ceil(context.measureText(password).width) + 28;
    canvas.height = 40;
    context.font = font;
    context.fillStyle = "#0f172a";
    context.textBaseline = "middle";
    context.fillText(password, 14, 20);
}

const challenges = [
    {
        title: "Supply Chain Compromise",
        situation:
            "The SOC has found a suspicious Northvale ERP plug-in release and is tracing it from the vendor build pipeline to bank endpoints.",
        objective:
            "Correlate the vendor build, installer, endpoint execution, reconnaissance, DNS, and network evidence to establish how the CinderLink intrusion began.",
        evidence:
            "In Splunk, search index=\"*\" dataset_phase=01_CinderLink and pivot across build history, process events, DNS, directory-query, and Zeek connection records.",
        walkthrough: "/labs/null-national-bank/content/walkthroughs/phase-01.html",
        tasks: [
            { prompt: "Which suspicious DNS hostname was queried before the implant's HTTPS activity?" },
            { prompt: "What exact command line installed the Northvale ERP plug-in for all users?" },
            { prompt: "What archive filename was specified for the BloodHound Active Directory collection?" },
            { prompt: "Which PowerShell cmdlet appears in the decoded, inert payload?" },
            { prompt: "Which JavaScript function is revealed by decoding the obfuscated script?" },
            { prompt: "Which program on the vendor infrastructure is associated with the compromised build pipeline?" },
            { prompt: "Which DLL was observed in the suspected side-loading event on MN-WS-102?" },
            { prompt: "Which IP address is identified as a C2 server? Submit either valid Phase 1 address." },
            { prompt: "Which file is named in the build command's injected update hook?" },
            { prompt: "Which workstation recorded the MSI self-uninstall?" }
        ],
    },
    {
        title: "Command and Control, Reconnaissance",
        situation:
            "CinderLink continues communicating while the actor establishes persistence and begins discovering the bank's hosts, directory, shares, and helpdesk process.",
        objective:
            "Trace the C2 changes and identify the evidence of internal reconnaissance and account manipulation.",
        evidence:
            "In Splunk, search index=\"*\" dataset_phase=02_CinderLink, then pivot among endpoint, Windows, syslog, DNS, and Zeek events.",
        image: "/labs/null-national-bank/images/01_phase.svg",
        walkthrough: "/labs/null-national-bank/content/walkthroughs/phase-02.html",
        tasks: [
            { prompt: "Which reserved domain is named as the source of the mock PowerUp.ps1 download?" },
            { prompt: "What is the second share directory listed in the MN-FS01 enumeration event?" },
            { prompt: "What full domain is queried for the DNS TXT fallback?" },
            { prompt: "Which Windows process is named as the claimed injection target, despite the skipped Process_Access event?" },
            { prompt: "What vendor-like service name is installed on MN-APP01?" },
            { prompt: "Which privileged AD group is queried by the reconnaissance command?" },
            { prompt: "Which subnet is covered by the slow ARP/ICMP discovery sweep?" },
            { prompt: "Which LDAP attribute is queried to enumerate service principal names?" },
            { prompt: "Which account is associated with SMB share enumeration on MN-FS01?" },
            { prompt: "Which employee does the caller impersonate during the helpdesk password and MFA reset?" }
        ],
    },
    {
        title: "Identity and Credential Compromise",
        situation:
            "The investigation has identified account-recovery manipulation and suspicious authentication, and is now tracing credential access and identity abuse.",
        objective:
            "Correlate the endpoint, Kerberos, directory, OAuth, token, and VPN evidence to determine which identity events are confirmed.",
        evidence:
            "In Splunk, search index=\"*\" dataset_phase=03_CinderLink and compare endpoint, Windows Security, syslog, VPN, and network events.",
        walkthrough: "/labs/null-national-bank/content/walkthroughs/phase-03.html",
        image: "/labs/null-national-bank/images/02_phase.svg",
        tasks: [
            { prompt: "What temporary file path is recorded for the suspicious DLL process event?" },
            { prompt: "How many user accounts were targeted by the credential spray?" },
            { prompt: "Which account is targeted by the MFA push storm?" },
            { prompt: "How many MFA pushes are denied before the approval?" },
            { prompt: "What executable is used for the dump-style process on MN-WS-101?" },
            { prompt: "Name one service account listed in the RC4 service-ticket requests." },
            { prompt: "Which directory-replication right is reported in the DCSync activity?" },
            { prompt: "What is the name of the rogue multi-tenant OAuth application?" },
            { prompt: "Which source IP is associated with the anomalous vikram.patel network logon?" },
            { prompt: "Which account succeeds on attempt 42 of the VPN password spray?" }
        ],
    },
    {
        title: "Lateral Movement and Persistence",
        situation:
            "The actor is using remote management, a checked-out credential, administrative shares, and Kerberos ticket reuse to move through the environment.",
        objective:
            "Identify the systems and artifacts in the lateral-movement chain, then distinguish persistence and staging from confirmed exfiltration.",
        evidence:
            "In Splunk, search index=\"*\" dataset_phase=04_CinderLink and pivot on process commands, logon IDs, service/task names, and file paths.",
        walkthrough: "/labs/null-national-bank/content/walkthroughs/phase-04.html",
        image: "/labs/null-national-bank/images/03_phase.svg",
        tasks: [
            { prompt: "Which command-line utility is used in the WMI remote process-creation chain?" },
            { prompt: "What source IP is associated with the WMI/WinRM network logon?" },
            { prompt: "Instead of gaining access through the PAM vault, what type of credential does the actor harvest?" },
            { prompt: "Which Windows administrative share is used to stage nvdutil.exe?" },
            { prompt: "What executable is run with the --mode stealth --persist arguments?" },
            { prompt: "Which service account is correlated across the synthetic TGT, CIFS ticket, logon, share-access, and renewal events?" },
            { prompt: "Which server records the final correlated Kerberos network logon?" },
            { prompt: "How long is the pass-the-ticket hop sequence described by the correlated synthetic events?" },
            { prompt: "What executable is run as the cryptominer on CI-RUNNER?" },
            { prompt: "What is the filename of the split archive prepared from Finance and BoardPapers?" }
        ],
    },
    {
        title: "Data Staging, Egress, and Residual Access",
        situation:
            "The final phase includes archive preparation, a separate web foothold, outbound traffic, a staging-only payment script change, and signs of residual persistence.",
        objective:
            "Correlate the endpoint and network evidence while separating observed activity, ground-truth conclusions, and unresolved impact.",
        evidence:
            "In Splunk, search index=\"*\" dataset_phase=05_CinderLink, then pivot across endpoint, Windows, syslog, and Zeek events.",
        walkthrough: "/labs/null-national-bank/content/walkthroughs/phase-05.html",
        image: "/labs/null-national-bank/images/04_phase.svg",
        tasks: [
            { prompt: "What full path is named for the synthetic timestamp-test file?" },
            { prompt: "Which IIS application pool is preserved in the synthetic w3wp.exe command line?" },
            { prompt: "What full path is listed as the output for the non-operational decryption stage?" },
            { prompt: "What was the execution status of the simulated child process in the synthetic process-tampering scenario?" },
            { prompt: "Which workstation makes the connection associated with the archive egress?" },
            { prompt: "What Zeek UID identifies that outbound connection?" },
            { prompt: "For approximately how long does the ground-truth scenario describe the low-and-slow transfer?" },
            { prompt: "In which environment is the payment-page script change recorded?" },
            { prompt: "How many bytes were sent in the blocked SMB transfer following the schema-only database command?" },
            { prompt: "Which source IP is associated with the late sqlsvc network logon to MN-DB01?" }
        ],
    }
];

const root = document.getElementById("nn-bank-portal");

if (root) {
    root.innerHTML = '<p class="nn-loading">Loading challenge...</p>';
    const reportPage = root.dataset.reportPage === "true";
    const challengeNumber = Number(root.dataset.challenge);
    if (
        !reportPage &&
        (!Number.isInteger(challengeNumber) ||
            challengeNumber < 1 ||
            challengeNumber > challenges.length)
    ) {
        throw new Error("Null National Bank portal has an invalid challenge number.");
    }

    const initialization = reportPage
        ? initializeReportPortal(root)
        : initializePortal(root, challengeNumber);
    initialization.catch((error) => {
        console.error("Challenge portal initialization failed.", error);
        root.textContent =
            "The challenge portal could not start. Refresh the page or contact your instructor.";
    });
}

async function initializePortal(root, challengeNumber) {
    const [verifierA, verifierB] = await loadVerifierParts();
    const challenge = challenges[challengeNumber - 1];
    const legacyProgressKey = "nn_task_progress_v2";
    if (localStorage.getItem(legacyProgressKey) !== null) {
        localStorage.removeItem(legacyProgressKey);
    }

    const obsoleteProgressKey = "nn_task_completion_v3";
    if (localStorage.getItem(obsoleteProgressKey) !== null) {
        localStorage.removeItem(obsoleteProgressKey);
    }

    const previousProgressKey = "nn_task_completion_v4";
    const progressKey = "nn_task_completion_v5";
    const completionDismissedKey = "nn_cinderlink_completion_dismissed_v1";
    const hasPreviousProgress =
        localStorage.getItem(progressKey) === null &&
        localStorage.getItem(previousProgressKey) !== null;
    const progress = JSON.parse(
        localStorage.getItem(progressKey) ??
            localStorage.getItem(previousProgressKey) ??
            "{}"
    );

    if (!progress || typeof progress !== "object" || Array.isArray(progress)) {
        throw new Error("Null National Bank portal has invalid saved progress.");
    }
    if (hasPreviousProgress) {
        delete progress["1"];
        localStorage.setItem(progressKey, JSON.stringify(progress));
        localStorage.removeItem(previousProgressKey);
    }

    function completedTasksFor(number) {
        const savedTasks = progress[String(number)] || [];
        if (
            !Array.isArray(savedTasks) ||
            savedTasks.some(
                (taskIndex) =>
                    !Number.isInteger(taskIndex) ||
                    taskIndex < 0 ||
                    taskIndex >= challenges[number - 1].tasks.length
            )
        ) {
            throw new Error(`Null National Bank portal has invalid saved tasks for challenge ${number}.`);
        }

        return Array.from(new Set(savedTasks));
    }

    function challengeIsComplete(number) {
        return completedTasksFor(number).length === challenges[number - 1].tasks.length;
    }

    let passwordAccepted = challengeIsComplete(challengeNumber);
    let walkthroughAccepted = false;
    let walkthroughLoading = false;
    let walkthroughMarkup = "";
    let walkthroughError = "";
    let threatIntelLoading = false;
    let threatIntelMarkup = "";
    let threatIntelError = "";
    let activeTab =
        challengeNumber === challenges.length &&
        challengeIsComplete(challengeNumber) &&
        localStorage.getItem(completionDismissedKey) !== "true"
            ? "challenge"
            : "threat-intel";
    const labUrl = "https://docs.blankdash.com/docs/05_detection/5.1_labs/nullnationalbank/";
    const shareCaption =
        "I just completed all five phases of the Null National Bank threat-hunting labs and decoded Operation CinderLink! I practiced detecting and analyzing complex cyber threats. Think you can do it? I dare you to take on the challenge.";
    const shareMessage = `${shareCaption} ${labUrl}`;

    async function loadThreatIntel() {
        threatIntelLoading = true;
        threatIntelError = "";
        render();
        try {
            const threatIntelPath =
                `${threatIntelContentBasePath}challenge-${String(challengeNumber).padStart(2, "0")}.html`;
            threatIntelMarkup = await loadStaticContent(
                threatIntelPath,
                `Challenge ${challengeNumber} Threat Intelligence`
            );
        } catch (error) {
            console.error(`Challenge ${challengeNumber} Threat Intelligence could not be loaded.`, error);
            threatIntelError = "Threat Intelligence could not be loaded. Check this challenge's Markdown file or retry.";
        }
        threatIntelLoading = false;
        render();
    }

    async function loadWalkthrough() {
        walkthroughLoading = true;
        walkthroughError = "";
        render();
        try {
            walkthroughMarkup = await loadStaticContent(
                challenge.walkthrough,
                `Challenge ${challengeNumber} walkthrough`
            );
        } catch (error) {
            console.error(`Challenge ${challengeNumber} walkthrough could not be loaded.`, error);
            walkthroughError = "The walkthrough could not be loaded. Check the Markdown file or retry.";
        }
        walkthroughLoading = false;
        render();
    }

    function render() {
        const previousChallengesComplete = challenges
            .slice(0, challengeNumber - 1)
            .every((_, index) => challengeIsComplete(index + 1));
        const completedTasks = completedTasksFor(challengeNumber);
        const completedTaskSet = new Set(completedTasks);
        const challengeComplete = completedTasks.length === challenge.tasks.length;
        const showCompletionCelebration =
            challengeNumber === challenges.length &&
            challengeComplete &&
            localStorage.getItem(completionDismissedKey) !== "true";

        const challengeContent = !previousChallengesComplete
            ? `
                <p>This challenge is locked. Submit all 10 flags in Challenge ${challengeNumber - 1} first.</p>
                <a class="nn-button" href="../challenge-${String(challengeNumber - 1).padStart(2, "0")}/">
                    Return to Challenge ${String(challengeNumber - 1).padStart(2, "0")}
                </a>
            `
            : !passwordAccepted
              ? `
                    <p>Enter the challenge password to continue.</p>
                    <form class="nn-password-form" data-password-purpose="challenge">
                        <label for="nn-challenge-password">CHALLENGE PASSWORD</label>
                        <input id="nn-challenge-password" type="password" autocomplete="off" required>
                        <button type="submit">Unlock Challenge</button>
                        <p class="nn-message" data-password-message aria-live="polite"></p>
                    </form>
                `
              : `
                    <section class="nn-brief">
                        <h3>Situation</h3>
                        <p>${challenge.situation}</p>
                        <h3>Investigation objective</h3>
                        <p>${challenge.objective}</p>
                        <h3>Evidence</h3>
                        <p>${challenge.evidence}</p>
                        ${
                            challenge.image
                                ? `<img class="nn-evidence-image" src="${challenge.image}" alt="Null National Bank network diagram showing hosts and numbered attack stages">`
                                : ""
                        }
                    </section>
                    <p class="nn-progress" role="status">
                        ${completedTasks.length} / ${challenge.tasks.length} flags submitted
                    </p>
                    <div class="nn-task-list">
                        ${challenge.tasks.map((task, index) => {
                            const complete = completedTaskSet.has(index);
                            return `
                                <section class="nn-task" data-complete="${complete}">
                                    <h3>Task ${index + 1}</h3>
                                    <p>${task.prompt}</p>
                                    ${
                                        complete
                                            ? '<p class="nn-message" role="status">Flag validated.</p>'
                                            : `
                                                <form class="nn-task-form" data-task-index="${index}">
                                                    <label for="flag-input-${index}">FLAG</label>
                                                    <input id="flag-input-${index}" type="text" autocomplete="off" spellcheck="false" required>
                                                    <button type="submit">Submit Flag</button>
                                                    <p class="nn-message" id="flag-message-${index}" aria-live="polite"></p>
                                                </form>
                                            `
                                    }
                                </section>
                            `;
                        }).join("")}
                    </div>
                    ${
                        challengeComplete
                            ? `
                                <p class="nn-message" role="status">Challenge completed. All 10 flags are validated.</p>
                                <div class="nn-next-password">
                                    <p>${challengeNumber < challenges.length ? `Challenge ${challengeNumber + 1} password` : "Report and Challenge 5 walkthrough password"}</p>
                                    <canvas id="next-password-display" role="img" aria-label="Next password"></canvas>
                                </div>
                                ${
                                    challengeNumber < challenges.length
                                        ? `<a class="nn-button" href="../challenge-${String(challengeNumber + 1).padStart(2, "0")}/">Continue to Challenge ${String(challengeNumber + 1).padStart(2, "0")}</a>`
                                        : '<a class="nn-button" href="../report/">Open Threat Report</a> <a class="nn-button" href="/docs/05_detection/5.1_labs/detection-engineering/">Continue to Detection Engineering</a>'
                                }
                            `
                            : ""
                    }
                `;
        const completionCelebration = showCompletionCelebration
            ? `
                <dialog class="nn-celebration-dialog" id="nn-completion-dialog" aria-labelledby="nn-completion-title">
                    <div class="nn-celebration-card">
                        <button class="nn-celebration-close" type="button" data-dismiss-celebration aria-label="Close congratulations">×</button>
                        <div class="nn-celebration-emblem" aria-hidden="true">
                            <svg viewBox="0 0 48 48" focusable="false">
                                <path d="M16 8h16v9c0 8-3 13-8 15-5-2-8-7-8-15V8Zm0 4H8v5c0 5 3 8 9 9m15-14h8v5c0 5-3 8-9 9M24 32v7m-8 2h16m-14-2h12" />
                            </svg>
                        </div>
                        <p class="nn-celebration-eyebrow">MISSION COMPLETE · ALL FIVE PHASES</p>
                        <h2 id="nn-completion-title">Congratulations, threat hunter!</h2>
                        <p class="nn-celebration-lead">You decoded Operation CinderLink.</p>
                        <p>You’ve mastered techniques to detect and analyze complex cyber threats, showing a deep understanding of advanced threat hunting.</p>
                        <div class="nn-celebration-share">
                            <p>Share your success and dare your friends to take on the labs.</p>
                            <div class="nn-share-actions">
                                <a class="nn-share-link" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(labUrl)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
                                <a class="nn-share-link" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(shareCaption)}&url=${encodeURIComponent(labUrl)}" target="_blank" rel="noopener noreferrer">X</a>
                                <a class="nn-share-link" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(labUrl)}" target="_blank" rel="noopener noreferrer">Facebook</a>
                                <a class="nn-share-link" href="https://wa.me/?text=${encodeURIComponent(shareMessage)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
                                <a class="nn-share-link" href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer">Instagram</a>
                            </div>
                            <button class="nn-copy-caption" type="button" data-native-share>Share using your device</button>
                            <button class="nn-copy-caption" type="button" data-copy-caption>Copy caption for Instagram or other socials</button>
                            <p class="nn-share-preview" data-share-preview></p>
                            <p class="nn-share-status" data-share-status aria-live="polite"></p>
                        </div>
                        <button class="nn-button nn-celebration-done" type="button" data-dismiss-celebration>Back to the lab</button>
                    </div>
                </dialog>
            `
            : "";

        const walkthroughContent = !walkthroughAccepted
            ? `
                <p>Enter the completion password to read this phase's walkthrough.</p>
                <form class="nn-password-form" data-password-purpose="walkthrough">
                    <label for="nn-walkthrough-password">WALKTHROUGH PASSWORD</label>
                    <input id="nn-walkthrough-password" type="password" autocomplete="off" required>
                    <button type="submit">Unlock Walkthrough</button>
                    <p class="nn-message" data-password-message aria-live="polite"></p>
                </form>
            `
            : walkthroughLoading
              ? '<p role="status">Loading walkthrough...</p>'
              : walkthroughError
                ? `
                    <p class="nn-message" role="alert">${walkthroughError}</p>
                    <button id="nn-retry-walkthrough" type="button">Retry</button>
                `
                : `<section class="nn-walkthrough-content nn-static-content">${walkthroughMarkup}</section>`;

        const threatIntelContent = !previousChallengesComplete
            ? `
                <p>This threat intel is locked. Submit all 10 flags in Challenge ${challengeNumber - 1} first.</p>
                <a class="nn-button" href="../challenge-${String(challengeNumber - 1).padStart(2, "0")}/">
                    Return to Challenge ${String(challengeNumber - 1).padStart(2, "0")}
                </a>
            `
            : !passwordAccepted
              ? `
                    <p>Enter the challenge password to view this threat intel.</p>
                    <form class="nn-password-form" data-password-purpose="challenge">
                        <label for="nn-threat-intel-password">CHALLENGE PASSWORD</label>
                        <input id="nn-threat-intel-password" type="password" autocomplete="off" required>
                        <button type="submit">Unlock Threat Intel</button>
                        <p class="nn-message" data-password-message aria-live="polite"></p>
                    </form>
                `
              : threatIntelLoading
                ? '<p role="status">Loading Threat Intelligence...</p>'
                : threatIntelError
                  ? `
                        <p class="nn-message" role="alert">${threatIntelError}</p>
                        <button class="nn-button" id="nn-retry-threat-intel" type="button">Retry</button>
                    `
                  : `<section class="nn-static-content">${threatIntelMarkup}</section>`;

        root.innerHTML = `
            <div class="nn-header">
                <h2>NULL NATIONAL BANK</h2>
                <p>Security Operations Centre</p>
            </div>
            <div class="nn-panel">
                <p class="nn-eyebrow">CHALLENGE ${challengeNumber} / ${challenges.length}</p>
                <h2>${challenge.title}</h2>
                <div class="nn-tabs" role="tablist" aria-label="Challenge sections">
                    <button class="nn-tab" type="button" role="tab" aria-selected="${activeTab === "threat-intel"}" data-portal-tab="threat-intel">Threat Intel</button>
                    <button class="nn-tab" type="button" role="tab" aria-selected="${activeTab === "challenge"}" data-portal-tab="challenge">Hunt Challenge</button>
                    <button class="nn-tab" type="button" role="tab" aria-selected="${activeTab === "walkthrough"}" data-portal-tab="walkthrough">Walkthrough</button>
                </div>
                <section class="nn-tab-panel" role="tabpanel">
                    ${
                        activeTab === "challenge"
                            ? challengeContent
                            : activeTab === "threat-intel"
                              ? threatIntelContent
                              : walkthroughContent
                    }
                </section>
            </div>
            ${completionCelebration}
        `;

        const celebrationDialog = root.querySelector("#nn-completion-dialog");
        if (celebrationDialog) {
            celebrationDialog.querySelector("[data-share-preview]").textContent = shareMessage;
            celebrationDialog.addEventListener("close", () => {
                localStorage.setItem(completionDismissedKey, "true");
            });
            celebrationDialog.querySelectorAll("[data-dismiss-celebration]").forEach((button) => {
                button.addEventListener("click", () => celebrationDialog.close());
            });
            celebrationDialog.querySelector("[data-native-share]")?.addEventListener("click", async () => {
                const status = celebrationDialog.querySelector("[data-share-status]");
                if (typeof navigator.share !== "function") {
                    status.textContent = "Device sharing isn't available here. Choose a social platform or copy the caption instead.";
                    return;
                }

                try {
                    await navigator.share({
                        title: "I completed the Null National Bank labs!",
                        text: shareCaption,
                        url: labUrl
                    });
                    status.textContent = "Thanks for sharing your achievement!";
                } catch (error) {
                    if (error.name === "AbortError") {
                        status.textContent = "Sharing cancelled.";
                    } else {
                        console.error("Could not share the completion achievement.", error);
                        status.textContent = "Could not open device sharing. Choose a social platform or copy the caption instead.";
                    }
                }
            });
            celebrationDialog.querySelector("[data-copy-caption]")?.addEventListener("click", async () => {
                const status = celebrationDialog.querySelector("[data-share-status]");
                try {
                    await navigator.clipboard.writeText(shareMessage);
                    status.textContent = "Caption and lab link copied. Paste them into your post!";
                } catch (error) {
                    console.error("Could not copy the completion caption.", error);
                    status.textContent = "Could not copy automatically. Select and copy the caption shown above.";
                }
            });
            celebrationDialog.addEventListener("click", (event) => {
                if (event.target === celebrationDialog) {
                    celebrationDialog.close();
                }
            });
            if (!celebrationDialog.open) {
                celebrationDialog.showModal();
                celebrationDialog.querySelector("[data-dismiss-celebration]").focus();
            }
        }

        root.querySelectorAll("[data-portal-tab]").forEach((tab) => {
            tab.addEventListener("click", () => {
                activeTab = tab.dataset.portalTab;
                if (
                    activeTab === "threat-intel" &&
                    previousChallengesComplete &&
                    passwordAccepted &&
                    !threatIntelLoading &&
                    !threatIntelMarkup &&
                    !threatIntelError
                ) {
                    loadThreatIntel();
                } else {
                    render();
                }
            });
        });

        root.querySelector("#nn-retry-walkthrough")?.addEventListener("click", loadWalkthrough);
        root.querySelector("#nn-retry-threat-intel")?.addEventListener("click", loadThreatIntel);

        const passwordCanvas = root.querySelector("#next-password-display");
        if (passwordCanvas) {
            const password =
                challengeNumber < challenges.length
                    ? revealPassword(verifierA, verifierB, challengeNumber + 1)
                    : revealReportPassword(verifierA, verifierB);
            drawPassword(passwordCanvas, password);
        }

        root.querySelectorAll(".nn-password-form").forEach((passwordForm) => {
            passwordForm.addEventListener("submit", async (event) => {
                event.preventDefault();
                const submitted = passwordForm.querySelector("input").value.trim();
                const message = passwordForm.querySelector("[data-password-message]");
                let submittedHash;
                try {
                    submittedHash = await sha256Hex(submitted);
                } catch (error) {
                    console.error("Portal password verification failed.", error);
                    message.textContent =
                        "Password verification is unavailable. Reload the page and try again.";
                    return;
                }

                const expectedHash =
                    passwordForm.dataset.passwordPurpose === "challenge"
                        ? joinHash(
                              verifierA.entries[challengeNumber - 1].p,
                              verifierB.entries[challengeNumber - 1].p
                          )
                        : challengeNumber < challenges.length
                          ? joinHash(
                                verifierA.entries[challengeNumber].p,
                                verifierB.entries[challengeNumber].p
                            )
                          : joinHash(verifierA.report.p, verifierB.report.p);
                if (submittedHash === expectedHash) {
                    if (passwordForm.dataset.passwordPurpose === "challenge") {
                        passwordAccepted = true;
                        if (activeTab === "threat-intel") {
                            await loadThreatIntel();
                        } else {
                            render();
                        }
                    } else {
                        walkthroughAccepted = true;
                        await loadWalkthrough();
                    }
                } else {
                    message.textContent = "Incorrect password. Try again.";
                }
            });
        });

        root.querySelectorAll(".nn-task-form").forEach((flagForm) => {
            flagForm.addEventListener("submit", async (event) => {
                event.preventDefault();
                const taskIndex = Number(flagForm.dataset.taskIndex);
                const submitted = document.getElementById(`flag-input-${taskIndex}`).value.trim();
                const message = document.getElementById(`flag-message-${taskIndex}`);
                let submittedHash;
                try {
                    submittedHash = await sha256Hex(submitted);
                } catch (error) {
                    console.error("Challenge flag verification failed.", error);
                    message.textContent =
                        "Flag verification is unavailable. Reload the page and try again.";
                    return;
                }

                const expectedHashes = joinHashes(
                    verifierA.entries[challengeNumber - 1].f[taskIndex],
                    verifierB.entries[challengeNumber - 1].f[taskIndex]
                );
                if (expectedHashes.includes(submittedHash)) {
                    const savedTasks = new Set(progress[String(challengeNumber)] || []);
                    savedTasks.add(taskIndex);
                    progress[String(challengeNumber)] = Array.from(savedTasks);
                    localStorage.setItem(progressKey, JSON.stringify(progress));
                    render();
                } else {
                    message.textContent = "Incorrect flag. Try again.";
                }
            });
        });
    }

    if (
        activeTab === "threat-intel" &&
        passwordAccepted &&
        challenges
            .slice(0, challengeNumber - 1)
            .every((_, index) => challengeIsComplete(index + 1))
    ) {
        loadThreatIntel();
    } else {
        render();
    }
}

async function initializeReportPortal(root) {
    const [verifierA, verifierB] = await loadVerifierParts();
    const expectedHash = joinHash(verifierA.report.p, verifierB.report.p);
    let reportAccepted = false;
    let reportLoading = false;
    let reportMarkup = "";
    let reportError = "";

    async function loadReport() {
        reportLoading = true;
        reportError = "";
        render();
        try {
            reportMarkup = await loadStaticContent(reportContentPath, "Threat Report");
        } catch (error) {
            console.error("Threat Report could not be loaded.", error);
            reportError = "The Threat Report could not be loaded. Check the Markdown file or retry.";
        }
        reportLoading = false;
        render();
    }

    function render() {
        root.innerHTML = `
            <div class="nn-header">
                <h2>NULL NATIONAL BANK</h2>
                <p>Threat Report</p>
            </div>
            <div class="nn-panel">
                ${
                    !reportAccepted
                        ? `
                            <h2>Unlock Threat Report</h2>
                            <p>Enter the password provided after completing Challenge 5.</p>
                            <form class="nn-password-form">
                                <label for="nn-report-password">REPORT PASSWORD</label>
                                <input id="nn-report-password" type="password" autocomplete="off" required>
                                <button type="submit">Unlock Report</button>
                                <p class="nn-message" data-password-message aria-live="polite"></p>
                            </form>
                        `
                        : reportLoading
                          ? '<p role="status">Loading Threat Report...</p>'
                          : reportError
                            ? `
                                <p class="nn-message" role="alert">${reportError}</p>
                                <button id="nn-retry-report" type="button">Retry</button>
                                <a class="nn-button" href="../challenge-05/">Return to Challenge 5</a>
                            `
                            : `
                                <section class="nn-static-content">${reportMarkup}</section>
                                <a class="nn-button" href="../challenge-05/">Return to Challenge 5</a>
                            `
                }
            </div>
        `;

        root.querySelector("#nn-retry-report")?.addEventListener("click", loadReport);

        const passwordForm = root.querySelector(".nn-password-form");
        if (passwordForm) {
            passwordForm.addEventListener("submit", async (event) => {
                event.preventDefault();
                const submitted = passwordForm.querySelector("input").value.trim();
                const message = passwordForm.querySelector("[data-password-message]");
                let submittedHash;
                try {
                    submittedHash = await sha256Hex(submitted);
                } catch (error) {
                    console.error("Report password verification failed.", error);
                    message.textContent =
                        "Password verification is unavailable. Reload the page and try again.";
                    return;
                }

                if (submittedHash === expectedHash) {
                    reportAccepted = true;
                    await loadReport();
                } else {
                    message.textContent = "Incorrect password. Try again.";
                }
            });
        }
    }

    render();
}
