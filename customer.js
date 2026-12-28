
const STORAGE_KEY = "repairproof_jobs";

let currentJob = null;
let selectedRating = 0;

function getJobs() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch {
        return [];
    }
}

function saveJobs(jobs) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

function money(value) {
    return "₹" + Number(value || 0).toFixed(2);
}

function showMessage(id, message, color = "#e9a3bd") {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = message;
        element.style.color = color;
    }
}

function getJobIndex(jobs, job) {
    return jobs.findIndex(item =>
        String(item.trackingCode || item.code || "") ===
        String(job.trackingCode || job.code || "") &&
        String(item.customerPhone || item.phone || "") ===
        String(job.customerPhone || job.phone || "")
    );
}

function findJob(code, phone) {
    return getJobs().find(job =>
        String(job.trackingCode || job.code || "").trim().toLowerCase() === code.trim().toLowerCase() &&
        String(job.customerPhone || job.phone || "").trim() === phone.trim()
    );
}

// TRACK REPAIR
document.getElementById("trackingForm")?.addEventListener("submit", function (event) {
    event.preventDefault();

    const code = document.getElementById("trackingCode").value.trim();
    const phone = document.getElementById("customerPhone").value.trim();

    const job = findJob(code, phone);

    if (!job) {
        showMessage(
            "trackingMessage",
            "No repair found. Check your tracking code and phone number.",
            "#ff7777"
        );

        document.getElementById("repairDetails").hidden = true;
        currentJob = null;
        return;
    }

    currentJob = job;

    showMessage(
        "trackingMessage",
        "Repair details found successfully!",
        "#8ee6a2"
    );

    document.getElementById("repairDetails").hidden = false;

    displayRepair(job);
});

// DISPLAY ALL REPAIR DETAILS
function displayRepair(job) {
    document.getElementById("repairId").textContent =
        job.trackingCode || job.code || "N/A";

    document.getElementById("repairCustomer").textContent =
        job.customerName || job.customer || "N/A";

    document.getElementById("repairDevice").textContent =
        job.device || "N/A";

    document.getElementById("repairIssue").textContent =
        job.issue || "N/A";

    document.getElementById("repairEstimate").textContent =
        money(job.estimate);

    document.getElementById("repairStatus").textContent =
        job.status || "Received";

    displayNotifications(job);
    displayTimeline(job);
    displayPhotos(job);
    displayApproval(job);
    displayBill(job);
    displayWarranty(job);
    displayShop(job);
    displayMessages(job);
    displayFeedback(job);
}

// CUSTOMER NOTIFICATIONS
function displayNotifications(job) {
    const container = document.getElementById("customerNotifications");
    const countElement = document.getElementById("unreadNotificationCount");
    const markButton = document.getElementById("markNotificationsRead");

    if (!container) return;

    const notifications = Array.isArray(job.notifications)
        ? job.notifications
        : [];

    const unreadCount = notifications.filter(notification =>
        notification.read !== true
    ).length;

    if (countElement) {
        countElement.textContent = unreadCount + " Unread";
    }

    if (!notifications.length) {
        container.innerHTML = "<p>No notifications available.</p>";

        if (markButton) markButton.style.display = "none";
        return;
    }

    if (markButton) {
        markButton.style.display = unreadCount > 0 ? "inline-block" : "none";
    }

    container.innerHTML = notifications.slice().reverse().map(notification => {
        const isUnread = notification.read !== true;

        return `
            <div class="notification-item ${isUnread ? "unread" : ""}">
                <p><strong>${escapeHTML(notification.type || "Update")}</strong></p>
                <p>${escapeHTML(notification.message || "You have a new notification.")}</p>
                <p class="notification-date">${escapeHTML(notification.date || "")}</p>
                <span class="notification-status">${isUnread ? "Unread" : "Read"}</span>
            </div>
        `;
    }).join("");
}

// MARK NOTIFICATIONS AS READ
document.getElementById("markNotificationsRead")?.addEventListener("click", function () {
    if (!currentJob) return;

    const jobs = getJobs();
    const index = getJobIndex(jobs, currentJob);

    if (index === -1) return;

    if (!Array.isArray(jobs[index].notifications)) {
        jobs[index].notifications = [];
    }

    jobs[index].notifications.forEach(notification => {
        notification.read = true;
    });

    saveJobs(jobs);
    currentJob = jobs[index];

    displayNotifications(currentJob);
});

// REPAIR TIMELINE
function displayTimeline(job) {
    const timeline = document.getElementById("repairTimeline");

    if (!timeline) return;

    const statuses = [
        "Received",
        "Diagnosing",
        "Repairing",
        "Ready",
        "Delivered"
    ];

    const currentIndex = statuses.indexOf(job.status || "Received");

    timeline.innerHTML = statuses.map((status, index) => `
        <div style="
            padding:12px;
            margin:8px 0;
            border-radius:8px;
            background:${index <= currentIndex ? "#54243c" : "#24202a"};
            color:${index <= currentIndex ? "#ffffff" : "#999"};
        ">
            ${index <= currentIndex ? "✓" : "○"} ${status}
        </div>
    `).join("");
}

// REPAIR PHOTOS
function displayPhotos(job) {
    const gallery = document.getElementById("evidenceGallery");

    if (!gallery) return;

    const photos = Array.isArray(job.photos) ? job.photos : [];

    if (!photos.length) {
        gallery.innerHTML = "<p>No repair photos uploaded yet.</p>";
        return;
    }

    gallery.innerHTML = photos.map(photo => {
        const data = typeof photo === "string" ? photo : photo.data;

        if (!data || !String(data).startsWith("data:image/")) return "";

        return `
            <img src="${data}"
                 alt="Repair evidence"
                 style="width:150px;height:120px;object-fit:cover;border-radius:10px;margin:6px;">
        `;
    }).join("");
}

// ADDITIONAL WORK APPROVAL
function displayApproval(job) {
    const details = document.getElementById("approvalDetails");
    const actions = document.getElementById("approvalActions");

    if (!details || !actions) return;

    const approval = job.approval;

    if (!approval) {
        details.innerHTML = "<p>No additional work approval requested.</p>";
        actions.innerHTML = "";
        return;
    }

    let photoHTML = "";

    if (approval.photo && approval.photo.data &&
        String(approval.photo.data).startsWith("data:image/")) {
        photoHTML = `
            <img src="${approval.photo.data}"
                 alt="Additional work evidence"
                 style="width:150px;border-radius:10px;margin-top:10px;">
        `;
    }

    details.innerHTML = `
        <p><strong>Additional Work:</strong> ${escapeHTML(approval.description)}</p>
        <p><strong>Additional Amount:</strong> ${money(approval.amount)}</p>
        <p><strong>Status:</strong> ${escapeHTML(approval.status)}</p>
        ${photoHTML}
    `;

    if (approval.status === "Pending") {
        actions.innerHTML = `
            <button type="button" id="approveWork"
                style="background:#278c58;color:white;padding:10px 18px;border:0;border-radius:7px;margin:8px;">
                Approve
            </button>

            <button type="button" id="rejectWork"
                style="background:#a8324a;color:white;padding:10px 18px;border:0;border-radius:7px;">
                Reject
            </button>
        `;

        document.getElementById("approveWork").addEventListener("click", () => {
            updateApproval("Approved");
        });

        document.getElementById("rejectWork").addEventListener("click", () => {
            updateApproval("Rejected");
        });
    } else {
        actions.innerHTML = "<p>Your response has been recorded.</p>";
    }
}

function updateApproval(status) {
    if (!currentJob || !currentJob.approval) return;

    const jobs = getJobs();
    const index = getJobIndex(jobs, currentJob);

    if (index === -1) return;

    jobs[index].approval.status = status;
    jobs[index].approval.responseDate = new Date().toLocaleString();

    saveJobs(jobs);
    currentJob = jobs[index];

    displayApproval(currentJob);

    showMessage(
        "approvalMessage",
        status === "Approved"
            ? "Additional work approved successfully."
            : "Additional work rejected.",
        "#8ee6a2"
    );
}

// DIGITAL BILL
function displayBill(job) {
    const billDetails = document.getElementById("billDetails");

    if (!billDetails) return;

    if (!job.bill) {
        billDetails.innerHTML = "<p>Your digital bill is not available yet.</p>";
        return;
    }

    const bill = job.bill;

    billDetails.innerHTML = `
        <div class="bill-content">
            <h3>RepairProof - Digital Bill</h3>
            <p><strong>Tracking ID:</strong> ${escapeHTML(job.trackingCode || job.code)}</p>
            <p><strong>Customer:</strong> ${escapeHTML(job.customerName || job.customer)}</p>
            <p><strong>Device:</strong> ${escapeHTML(job.device)}</p>
            <hr>
            <p>Labour Charges: ${money(bill.labour)}</p>
            <p>Parts Charges: ${money(bill.parts)}</p>
            <p>Other Charges: ${money(bill.other)}</p>
            <hr>
            <h3>Total: ${money(bill.total)}</h3>
            <p><strong>Bill Date:</strong> ${escapeHTML(bill.date)}</p>
            <p><strong>Notes:</strong> ${escapeHTML(bill.notes || "No additional notes")}</p>
            <button type="button" id="printBill"
                style="background:#922f4a;color:white;padding:10px 18px;border:0;border-radius:7px;margin-top:12px;">
                Print Bill
            </button>
        </div>
    `;

    document.getElementById("printBill").addEventListener("click", () => {
        window.print();
    });
}

// WARRANTY CARD
function displayWarranty(job) {
    const warrantyDetails = document.getElementById("warrantyDetails");

    if (!warrantyDetails) return;

    if (!job.bill || !job.bill.warranty || job.bill.warranty === "No Warranty") {
        warrantyDetails.innerHTML = "<p>No warranty available for this repair.</p>";
        return;
    }

    warrantyDetails.innerHTML = `
        <h3>RepairProof - Warranty Card</h3>
        <p><strong>Customer:</strong> ${escapeHTML(job.customerName || job.customer)}</p>
        <p><strong>Device:</strong> ${escapeHTML(job.device)}</p>
        <p><strong>Warranty Duration:</strong> ${escapeHTML(job.bill.warranty)}</p>
        <p><strong>Warranty Expiry:</strong> ${escapeHTML(job.bill.warrantyEnd || "Not specified")}</p>
        <p>Keep this card for future warranty claims.</p>
    `;
}

// SHOP CONTACT DETAILS
function displayShop(job) {
    let profile = {};

    try {
        profile = JSON.parse(localStorage.getItem("repairproof_profile") || "{}");
    } catch {
        profile = {};
    }

    document.getElementById("shopContactName").textContent =
        profile.name || profile.shopName || "RepairProof Service Center";

    document.getElementById("shopContactPhone").textContent =
        profile.phone || profile.shopPhone || "Not available";

    document.getElementById("shopContactAddress").textContent =
        profile.address || profile.shopAddress || "Not available";
}

// CUSTOMER AND SHOP MESSAGES
function displayMessages(job) {
    const container = document.getElementById("customerMessages");

    if (!container) return;

    const messages = Array.isArray(job.messages) ? job.messages : [];

    if (!messages.length) {
        container.innerHTML = "<p>No messages yet.</p>";
        return;
    }

    container.innerHTML = messages.map(message => `
        <div style="background:#28232d;padding:12px;border-radius:8px;margin:8px 0;">
            <strong>${escapeHTML(message.sender || "Customer")}</strong>
            <p>${escapeHTML(message.text || "")}</p>
            <small>${escapeHTML(message.date || "")}</small>
        </div>
    `).join("");
}

// SEND CUSTOMER MESSAGE
document.getElementById("customerMessageForm")?.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!currentJob) {
        showMessage("messageFeedback", "Track your repair first.", "#ff7777");
        return;
    }

    const input = document.getElementById("customerMessage");
    const messageText = input.value.trim();

    if (!messageText) return;

    const jobs = getJobs();
    const index = getJobIndex(jobs, currentJob);

    if (index === -1) return;

    if (!Array.isArray(jobs[index].messages)) {
        jobs[index].messages = [];
    }

    jobs[index].messages.push({
        sender: "Customer",
        text: messageText,
        date: new Date().toLocaleString()
    });

    saveJobs(jobs);
    currentJob = jobs[index];

    input.value = "";
    displayMessages(currentJob);

    showMessage("messageFeedback", "Message sent successfully!", "#8ee6a2");
});

// CUSTOMER FEEDBACK AND RATING
function displayFeedback(job) {
    const form = document.getElementById("feedbackForm");
    const status = document.getElementById("feedbackStatus");
    const message = document.getElementById("feedbackMessage");
    const commentInput = document.getElementById("feedbackComment");
    const ratingText = document.getElementById("selectedRating");

    if (!form || !status || !message) return;

    const feedback = job.feedback;
    selectedRating = 0;

    if (commentInput) commentInput.value = "";

    updateStarDisplay();

    if (feedback && Number(feedback.rating) >= 1 && Number(feedback.rating) <= 5) {
        form.hidden = true;

        status.textContent = "Thank you! You have already submitted your feedback.";

        const rating = Math.max(1, Math.min(5, Number(feedback.rating)));

        message.innerHTML = `
            <div class="feedback-success">
                <h3>Your Feedback</h3>
                <p class="stars">${"★".repeat(rating)}${"☆".repeat(5 - rating)}</p>
                <p><strong>Rating:</strong> ${rating}/5</p>
                <p><strong>Comment:</strong> ${escapeHTML(feedback.comment || "No comment provided")}</p>
                <p><strong>Date:</strong> ${escapeHTML(feedback.date || "")}</p>
            </div>
        `;
        return;
    }

    message.innerHTML = "";

    if (String(job.status || "").trim().toLowerCase() !== "delivered") {
        form.hidden = true;
        status.textContent = "Feedback is available after your repair is delivered.";
        return;
    }

    status.textContent = "Your repair is delivered. Please rate our service!";
    form.hidden = false;

    if (ratingText) {
        ratingText.textContent = "Select your rating";
    }
}

// STAR SELECTION
function updateStarDisplay() {
    document.querySelectorAll("#feedbackStars button").forEach(button => {
        const rating = Number(button.dataset.rating);

        button.classList.toggle("active", rating <= selectedRating);
        button.setAttribute("aria-pressed", rating === selectedRating ? "true" : "false");
    });

    const ratingText = document.getElementById("selectedRating");

    if (ratingText && selectedRating > 0) {
        ratingText.textContent = selectedRating + " out of 5 stars selected";
    }
}

document.querySelectorAll("#feedbackStars button").forEach(button => {
    button.addEventListener("click", function () {
        selectedRating = Number(this.dataset.rating);
        updateStarDisplay();
    });
});

// SUBMIT CUSTOMER FEEDBACK
document.getElementById("feedbackForm")?.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!currentJob) {
        showMessage("feedbackStatus", "Track your repair first.", "#ff7777");
        return;
    }

    const jobs = getJobs();
    const index = getJobIndex(jobs, currentJob);

    if (index === -1) {
        showMessage("feedbackStatus", "Repair record not found.", "#ff7777");
        return;
    }

    const latestJob = jobs[index];

    if (String(latestJob.status || "").trim().toLowerCase() !== "delivered") {
        showMessage("feedbackStatus", "Feedback is available after delivery.", "#ff7777");
        return;
    }

    if (latestJob.feedback && Number(latestJob.feedback.rating) >= 1) {
        currentJob = latestJob;
        displayFeedback(currentJob);
        return;
    }

    if (selectedRating < 1 || selectedRating > 5) {
        showMessage("feedbackStatus", "Please select a star rating.", "#ff7777");
        return;
    }

    const commentInput = document.getElementById("feedbackComment");
    const comment = commentInput ? commentInput.value.trim() : "";

    latestJob.feedback = {
        rating: selectedRating,
        comment: comment,
        date: new Date().toLocaleString()
    };

    saveJobs(jobs);
    currentJob = latestJob;

    displayFeedback(currentJob);

    showMessage(
        "feedbackStatus",
        "Thank you for sharing your feedback!",
        "#8ee6a2"
    );
});
