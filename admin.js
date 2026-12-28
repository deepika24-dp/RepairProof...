
/* ==============================
   REPAIRPROOF - ADMIN JAVASCRIPT
   Demo version using localStorage
================================ */

const STORAGE_KEY = "repairproof_jobs";
const USER_KEY = "repairproof_user";

let jobs = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

const $ = (id) => document.getElementById(id);

function saveJobs() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
}

function getValue(...ids) {
    for (const id of ids) {
        const element = $(id);
        if (element) return element.value.trim();
    }
    return "";
}

function showMessage(message) {
    alert(message);
}

function generateCode() {
    return "RP" + Math.random().toString(36).substring(2, 9).toUpperCase();
}

function addNotification(job, type, message) {
    if (!Array.isArray(job.notifications)) {
        job.notifications = [];
    }

    job.notifications.push({
        id: "NOT" + Date.now() + Math.random().toString(36).substring(2, 6),
        type: type,
        message: message,
        date: new Date().toLocaleString(),
        read: false
    });
}

/* LOGIN - DEMO ONLY */

const loginForm = $("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const email = getValue("loginEmail", "authEmail", "email");
        const password = getValue("loginPassword", "authPassword", "password");

        if (!email || !password) {
            showMessage("Enter your email and password.");
            return;
        }

        localStorage.setItem(USER_KEY, email);

        if ($("loginOverlay")) {
            $("loginOverlay").style.display = "none";
        }

        showMessage("Demo login successful!");
    });
}

if (localStorage.getItem(USER_KEY) && $("loginOverlay")) {
    $("loginOverlay").style.display = "none";
}

const logoutBtn = $("logoutBtn");

if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
        localStorage.removeItem(USER_KEY);
        location.reload();
    });
}

/* PAGE NAVIGATION */

document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", function () {
        const page = this.dataset.page;

        document.querySelectorAll(".page-section").forEach(section => {
            section.style.display = "none";
        });

        const target = $(page + "Page") || $(page);

        if (target) target.style.display = "block";

        document.querySelectorAll("[data-page]").forEach(item => {
            item.classList.remove("active");
        });

        this.classList.add("active");
    });
});

/* CREATE NEW REPAIR */

const repairForm = $("repairForm") || $("newRepairForm");

if (repairForm) {
    repairForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const customer = getValue("customerName", "customer");
        const phone = getValue("customerPhone", "phone");
        const device = getValue("deviceName", "device");
        const issue = getValue("repairIssue", "issue");
        const estimate = getValue("estimate", "repairEstimate");

        if (!customer || !phone || !device || !issue) {
            showMessage("Please fill all required repair details.");
            return;
        }

        const photoInput = $("initialPhotos") || $("repairPhotos");

        let photos = [];

        if (photoInput && photoInput.files.length) {
            try {
                photos = await Promise.all(
                    Array.from(photoInput.files).map(file => {
                        return new Promise((resolve, reject) => {
                            const reader = new FileReader();

                            reader.onload = () => {
                                resolve({
                                    name: file.name,
                                    data: reader.result
                                });
                            };

                            reader.onerror = reject;
                            reader.readAsDataURL(file);
                        });
                    })
                );
            } catch (error) {
                showMessage("Unable to upload photos. Please try again.");
                return;
            }
        }

        const trackingCode = generateCode();

        const job = {
            id: trackingCode,
            code: trackingCode,
            trackingCode: trackingCode,

            customer: customer,
            customerName: customer,

            phone: phone,
            customerPhone: phone,

            device: device,
            issue: issue,
            estimate: Number(estimate) || 0,

            status: "Received",

            photos: photos,

            timeline: [{
                status: "Received",
                date: new Date().toLocaleString()
            }],

            approval: null,
            messages: [],
            notifications: [],
            bill: null,

            createdAt: new Date().toLocaleString()
        };

        addNotification(
            job,
            "Repair Registered",
            "Your repair has been registered successfully. Tracking ID: " +
            trackingCode +
            ". Current status: Received."
        );

        jobs.push(job);
        saveJobs();

        showMessage(
            "Repair created successfully!\nTracking Code: " + trackingCode
        );

        repairForm.reset();

        renderJobs();
        renderDashboard();
        renderApprovals();
    });
}

/* REPAIR JOBS TABLE */

function renderJobs() {
    const table = $("jobsTableBody") || $("repairJobsBody");

    if (!table) return;

    table.innerHTML = "";

    if (jobs.length === 0) {
        table.innerHTML = `
            <tr><td colspan="6">No repair jobs found.</td></tr>
        `;
        return;
    }

    jobs.forEach(job => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHTML(job.trackingCode || job.code)}</td>
            <td>${escapeHTML(job.customerName || job.customer)}</td>
            <td>${escapeHTML(job.device)}</td>
            <td>${escapeHTML(job.issue)}</td>
            <td>
                <select class="status-select" data-id="${escapeHTML(job.id)}">
                    ${["Received", "Diagnosing", "Repairing", "Ready", "Delivered"]
                        .map(status => `
                            <option value="${status}" ${job.status === status ? "selected" : ""}>
                                ${status}
                            </option>
                        `).join("")}
                </select>
            </td>
            <td>₹${Number(job.estimate).toLocaleString("en-IN")}</td>
        `;

        table.appendChild(row);
    });

    table.querySelectorAll(".status-select").forEach(select => {
        select.addEventListener("change", function () {
            updateStatus(this.dataset.id, this.value);
        });
    });
}

/* UPDATE STATUS + CUSTOMER NOTIFICATION */

function updateStatus(id, status) {
    const job = jobs.find(item => item.id === id);

    if (!job) return;

    const oldStatus = job.status || "Received";

    if (oldStatus === status) return;

    job.status = status;

    if (!Array.isArray(job.timeline)) {
        job.timeline = [];
    }

    job.timeline.push({
        status: status,
        date: new Date().toLocaleString()
    });

    addNotification(
        job,
        "Repair Status Updated",
        "Your repair status has been updated from " +
        oldStatus +
        " to " +
        status +
        "."
    );

    saveJobs();

    renderJobs();
    renderDashboard();
    renderApprovals();

    showMessage("Repair status updated! Customer notification sent.");
}

/* DASHBOARD STATISTICS */

function renderDashboard() {
    const total = jobs.length;

    const active = jobs.filter(job =>
        !["Ready", "Delivered"].includes(job.status)
    ).length;

    const completed = jobs.filter(job =>
        job.status === "Delivered"
    ).length;

    const pending = jobs.filter(job =>
        job.approval?.status === "Pending"
    ).length;

    setText(["totalJobs", "totalRepairs"], total);
    setText(["activeJobs", "activeRepairs"], active);
    setText(["completedJobs", "completedRepairs"], completed);
    setText(["pendingApprovals", "approvalCount"], pending);
}

function setText(ids, value) {
    ids.forEach(id => {
        if ($(id)) $(id).textContent = value;
    });
}

/* APPROVALS */

function renderApprovals() {
    const container = $("approvalsList") || $("approvalList");

    if (!container) return;

    const pendingJobs = jobs.filter(job =>
        job.approval?.status === "Pending"
    );

    if (!pendingJobs.length) {
        container.innerHTML = "<p>No pending approvals.</p>";
        return;
    }

    container.innerHTML = pendingJobs.map(job => `
        <div class="approval-item">
            <h3>${escapeHTML(job.customerName || job.customer)}</h3>
            <p>${escapeHTML(job.device)}</p>
            <p>${escapeHTML(job.approval.description || job.approval.reason || "")}</p>
            <p>Additional Cost: ₹${Number(job.approval.amount).toLocaleString("en-IN")}</p>
            <p>Customer Response: ${escapeHTML(job.approval.status)}</p>
        </div>
    `).join("");
}

/* REQUEST ADDITIONAL WORK APPROVAL */

function requestApproval(jobId, description, amount, photo = null) {
    const job = jobs.find(item => item.id === jobId);

    if (!job) {
        showMessage("Repair record not found.");
        return;
    }

    job.approval = {
        description: description,
        reason: description,
        amount: Number(amount) || 0,
        photo: photo,
        status: "Pending",
        date: new Date().toLocaleString(),
        responseDate: ""
    };

    addNotification(
        job,
        "Additional Work Approval",
        "The shop has requested your approval for additional work: " +
        description +
        ". Additional cost: ₹" +
        Number(amount || 0) +
        ". Please review and respond."
    );

    saveJobs();
    renderApprovals();
    renderDashboard();

    showMessage("Approval request saved and customer notification created.");
}

/* SHOP PROFILE */

const profileForm = $("profileForm");

if (profileForm) {
    profileForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const profile = {
            name: getValue("shopName"),
            phone: getValue("shopPhone"),
            address: getValue("shopAddress")
        };

        localStorage.setItem(
            "repairproof_profile",
            JSON.stringify(profile)
        );

        showMessage("Shop profile saved!");
    });
}

function loadProfile() {
    const profile = JSON.parse(
        localStorage.getItem("repairproof_profile") || "{}"
    );

    if ($("shopName")) $("shopName").value = profile.name || "";
    if ($("shopPhone")) $("shopPhone").value = profile.phone || "";
    if ($("shopAddress")) $("shopAddress").value = profile.address || "";
}

/* SECURITY - DISPLAY TEXT SAFELY */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

/* INITIAL LOAD */

renderJobs();
renderDashboard();
renderApprovals();
loadProfile();
