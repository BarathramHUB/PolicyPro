"use strict";

/* =========================================
   POLICYPRO - APPLICATION ENGINE
   Vanilla JavaScript
========================================= */

/* ---------- DATABASE ---------- */

const STORAGE_KEY = "policypro_policies";
const ENDORSEMENT_KEY = "policypro_endorsements";
const PAYMENT_KEY = "policypro_payments";

const samplePolicies = [
    {
        id: "POL-2026-001",
        name: "John Smith",
        email: "john@example.com",
        phone: "+91 9876543210",
        type: "Life Insurance",
        coverage: 500000,
        premium: 5000,
        start: "2026-01-01",
        end: "2027-01-01",
        status: "Active"
    },
    {
        id: "POL-2026-002",
        name: "Sarah Johnson",
        email: "sarah@example.com",
        phone: "+91 9876543211",
        type: "Health Insurance",
        coverage: 200000,
        premium: 2500,
        start: "2026-03-15",
        end: "2027-03-15",
        status: "Active"
    },
    {
        id: "POL-2026-003",
        name: "Michael Brown",
        email: "michael@example.com",
        phone: "+91 9876543212",
        type: "Auto Insurance",
        coverage: 800000,
        premium: 8500,
        start: "2026-02-01",
        end: "2027-02-01",
        status: "Pending"
    },
    {
        id: "POL-2026-004",
        name: "Emily Davis",
        email: "emily@example.com",
        phone: "+91 9876543213",
        type: "Home Insurance",
        coverage: 1200000,
        premium: 12000,
        start: "2025-01-01",
        end: "2026-01-01",
        status: "Expired"
    },
    {
        id: "POL-2026-005",
        name: "David Wilson",
        email: "david@example.com",
        phone: "+91 9876543214",
        type: "Travel Insurance",
        coverage: 300000,
        premium: 3000,
        start: "2026-05-01",
        end: "2026-12-01",
        status: "Cancelled"
    }
];

let policies = loadData(STORAGE_KEY, samplePolicies);
let endorsements = loadData(ENDORSEMENT_KEY, []);
let payments = loadData(PAYMENT_KEY, {});
let currentStep = 1;

/* ---------- UTILITIES ---------- */

function loadData(key, fallback) {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : structuredClone(fallback);
    } catch (error) {
        console.error("Storage error:", error);
        return structuredClone(fallback);
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(policies));
    localStorage.setItem(ENDORSEMENT_KEY, JSON.stringify(endorsements));
    localStorage.setItem(PAYMENT_KEY, JSON.stringify(payments));
}

function money(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(Number(value) || 0);
}

function formatDate(date) {
    if (!date) return "—";

    return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function getStatusClass(status) {
    return "status-" + status.toLowerCase();
}

function showToast(message) {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");

    toast.className = "toast";
    toast.innerHTML = `
        <i class="fa-solid fa-circle-check"></i>
        <span>${escapeHTML(message)}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function getPolicy(id) {
    return policies.find(policy => policy.id === id);
}

/* ---------- NAVIGATION ---------- */

const navLinks = document.querySelectorAll(".nav-link");
const pages = document.querySelectorAll(".page");

function navigateTo(pageName) {
    const target = document.getElementById(pageName);

    if (!target) return;

    pages.forEach(page => page.classList.remove("active-page"));

    target.classList.add("active-page");

    navLinks.forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.page === pageName
        );
    });

    document.getElementById("breadcrumbTitle").textContent =
        pageName.charAt(0).toUpperCase() + pageName.slice(1);

    document.getElementById("sidebar").classList.remove("open");

    window.location.hash = pageName;

    if (pageName === "renewals") renderRenewals();
    if (pageName === "endorsements") renderEndorsements();
    if (pageName === "premiums") renderPremiums();
    if (pageName === "reports") renderReports();
    if (pageName === "policies") renderPolicies();
}

navLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        navigateTo(link.dataset.page);
    });
});

document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => {
        navigateTo(button.dataset.go);
    });
});

document.getElementById("menuToggle").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
});

/* ---------- DASHBOARD ---------- */

function renderDashboard() {
    const total = policies.length;

    const active = policies.filter(p => p.status === "Active").length;
    const pending = policies.filter(p => p.status === "Pending").length;
    const expired = policies.filter(p => p.status === "Expired").length;
    const cancelled = policies.filter(p => p.status === "Cancelled").length;

    const totalPremium = policies
        .filter(p => p.status !== "Cancelled")
        .reduce((sum, p) => sum + Number(p.premium), 0);

    document.getElementById("totalPolicies").textContent = total;
    document.getElementById("activePolicies").textContent = active;
    document.getElementById("pendingPolicies").textContent = pending;
    document.getElementById("totalPremium").textContent = money(totalPremium);

    document.getElementById("navPolicyCount").textContent = total;

    document.getElementById("chartTotal").textContent = total;

    document.getElementById("legendActive").textContent = active;
    document.getElementById("legendPending").textContent = pending;
    document.getElementById("legendExpired").textContent = expired;
    document.getElementById("legendCancelled").textContent = cancelled;

    const counts = [active, pending, expired, cancelled];
    const colors = ["#10b981", "#fbbf24", "#ef4444", "#cbd5e1"];

    let currentAngle = 0;

    const gradient = counts.map((count, index) => {
        const angle = total ? (count / total) * 360 : 0;
        const start = currentAngle;
        currentAngle += angle;

        return `${colors[index]} ${start}deg ${currentAngle}deg`;
    }).join(", ");

    document.getElementById("donutChart").style.background =
        total ? `conic-gradient(${gradient})` : "#d1d5db";

    renderInsights();
    renderRecentPolicies();
}

function renderInsights() {
    const container = document.getElementById("insightsList");

    const types = [
        "Life Insurance",
        "Health Insurance",
        "Auto Insurance",
        "Home Insurance",
        "Travel Insurance",
        "Business Insurance"
    ];

    container.innerHTML = types.map(type => {
        const count = policies.filter(p => p.type === type).length;
        const percentage = policies.length
            ? Math.round((count / policies.length) * 100)
            : 0;

        return `
            <div class="insight-item">
                <div class="insight-top">
                    <span>${type}</span>
                    <span>${count} policies · ${percentage}%</span>
                </div>
                <div class="progress-track">
                    <div class="progress-fill" style="width:${percentage}%"></div>
                </div>
            </div>
        `;
    }).join("");
}

function renderRecentPolicies() {
    const container = document.getElementById("recentPolicies");

    const recent = [...policies].slice(-5).reverse();

    if (!recent.length) {
        container.innerHTML = `<tr><td colspan="6" class="empty-state">No policies available.</td></tr>`;
        return;
    }

    container.innerHTML = recent.map(policy => `
        <tr>
            <td class="policy-id">${escapeHTML(policy.id)}</td>
            <td>
                <div class="customer-name">${escapeHTML(policy.name)}</div>
                <div class="customer-email">${escapeHTML(policy.email)}</div>
            </td>
            <td>${escapeHTML(policy.type)}</td>
            <td>${money(policy.premium)}</td>
            <td><span class="status ${getStatusClass(policy.status)}">${escapeHTML(policy.status)}</span></td>
            <td>
                <button class="action-btn" data-action="view" data-id="${escapeHTML(policy.id)}" title="View">
                    <i class="fa-solid fa-eye"></i>
                </button>
            </td>
        </tr>
    `).join("");
}

/* ---------- POLICY LIST ---------- */

function renderPolicies() {
    const search = document.getElementById("policySearch").value.toLowerCase();
    const status = document.getElementById("statusFilter").value;
    const type = document.getElementById("typeFilter").value;

    const filtered = policies.filter(policy => {
        const matchesSearch =
            policy.id.toLowerCase().includes(search) ||
            policy.name.toLowerCase().includes(search) ||
            policy.email.toLowerCase().includes(search);

        return matchesSearch &&
            (!status || policy.status === status) &&
            (!type || policy.type === type);
    });

    const container = document.getElementById("allPolicies");

    if (!filtered.length) {
        container.innerHTML = `<tr><td colspan="7" class="empty-state">No matching policies found.</td></tr>`;
        return;
    }

    container.innerHTML = filtered.map(policy => `
        <tr>
            <td class="policy-id">${escapeHTML(policy.id)}</td>
            <td>
                <div class="customer-name">${escapeHTML(policy.name)}</div>
                <div class="customer-email">${escapeHTML(policy.email)}</div>
            </td>
            <td>${escapeHTML(policy.type)}</td>
            <td>${money(policy.coverage)}</td>
            <td>${money(policy.premium)}</td>
            <td><span class="status ${getStatusClass(policy.status)}">${escapeHTML(policy.status)}</span></td>
            <td>
                <button class="action-btn" data-action="view" data-id="${escapeHTML(policy.id)}" title="View">
                    <i class="fa-solid fa-eye"></i>
                </button>
                <button class="action-btn" data-action="delete" data-id="${escapeHTML(policy.id)}" title="Delete">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join("");
}

document.getElementById("policySearch").addEventListener("input", renderPolicies);
document.getElementById("statusFilter").addEventListener("change", renderPolicies);
document.getElementById("typeFilter").addEventListener("change", renderPolicies);

/* ---------- POLICY DETAILS ---------- */

function viewPolicy(id) {
    const policy = getPolicy(id);
    if (!policy) return;

    document.getElementById("modalContent").innerHTML = `
        <div class="modal-detail-grid">
            <div class="modal-detail"><small>Policy Number</small><strong>${escapeHTML(policy.id)}</strong></div>
            <div class="modal-detail"><small>Policy Status</small><strong>${escapeHTML(policy.status)}</strong></div>
            <div class="modal-detail"><small>Policyholder</small><strong>${escapeHTML(policy.name)}</strong></div>
            <div class="modal-detail"><small>Email</small><strong>${escapeHTML(policy.email)}</strong></div>
            <div class="modal-detail"><small>Phone</small><strong>${escapeHTML(policy.phone || "Not provided")}</strong></div>
            <div class="modal-detail"><small>Policy Type</small><strong>${escapeHTML(policy.type)}</strong></div>
            <div class="modal-detail"><small>Coverage Amount</small><strong>${money(policy.coverage)}</strong></div>
            <div class="modal-detail"><small>Annual Premium</small><strong>${money(policy.premium)}</strong></div>
            <div class="modal-detail"><small>Start Date</small><strong>${formatDate(policy.start)}</strong></div>
            <div class="modal-detail"><small>End Date</small><strong>${formatDate(policy.end)}</strong></div>
        </div>
    `;

    document.getElementById("detailModal").classList.add("show");
}

document.getElementById("closeModal").addEventListener("click", () => {
    document.getElementById("detailModal").classList.remove("show");
});

document.getElementById("detailModal").addEventListener("click", event => {
    if (event.target.id === "detailModal") {
        event.currentTarget.classList.remove("show");
    }
});

/* ---------- TABLE ACTIONS ---------- */

document.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "view") {
        viewPolicy(id);
    }

    if (action === "delete") {
        const confirmed = confirm(`Are you sure you want to delete ${id}?`);

        if (confirmed) {
            policies = policies.filter(policy => policy.id !== id);
            delete payments[id];

            saveData();
            refreshApp();
            showToast("Policy deleted successfully.");
        }
    }

    if (action === "renew") {
        const policy = getPolicy(id);

        if (policy && ["Expired", "Active"].includes(policy.status)) {
            policy.status = "Renewed";

            const nextDate = new Date(policy.end + "T00:00:00");
            nextDate.setFullYear(nextDate.getFullYear() + 1);
            policy.end = nextDate.toISOString().slice(0, 10);

            saveData();
            refreshApp();
            showToast("Policy renewal simulated successfully.");
        }
    }

    if (action === "pay") {
        const policy = getPolicy(id);

        if (policy) {
            payments[id] = "Paid";
            saveData();
            renderPremiums();
            showToast("Demo payment marked as paid.");
        }
    }

    if (action === "cancel") {
        const policy = getPolicy(id);

        if (policy && confirm(`Cancel policy ${id}?`)) {
            policy.status = "Cancelled";
            saveData();
            refreshApp();
            showToast("Policy cancelled successfully.");
        }
    }
});

/* ---------- MULTI-STEP FORM ---------- */

const form = document.getElementById("policyForm");

function updateFormStep() {
    document.querySelectorAll(".form-step").forEach(step => {
        step.classList.toggle(
            "active",
            Number(step.dataset.formStep) === currentStep
        );
    });

    document.querySelectorAll(".progress-step").forEach(step => {
        step.classList.toggle(
            "active",
            Number(step.dataset.step) <= currentStep
        );
    });

    document.getElementById("prevStep").hidden = currentStep === 1;
    document.getElementById("nextStep").hidden = currentStep === 3;
    document.getElementById("submitPolicy").hidden = currentStep !== 3;

    if (currentStep === 3) buildReview();
}

function validateCurrentStep() {
    const step = document.querySelector(
        `[data-form-step="${currentStep}"]`
    );

    const fields = step.querySelectorAll("input, select");

    for (const field of fields) {
        if (!field.checkValidity()) {
            field.reportValidity();
            return false;
        }
    }

    if (currentStep === 2) {
        const start = document.getElementById("startDate").value;
        const end = document.getElementById("endDate").value;

        if (new Date(end) <= new Date(start)) {
            showToast("End date must be after the start date.");
            return false;
        }
    }

    return true;
}

document.getElementById("nextStep").addEventListener("click", () => {
    if (!validateCurrentStep()) return;

    currentStep = Math.min(currentStep + 1, 3);
    updateFormStep();
});

document.getElementById("prevStep").addEventListener("click", () => {
    currentStep = Math.max(currentStep - 1, 1);
    updateFormStep();
});

function buildReview() {
    const values = [
        ["Policyholder", document.getElementById("holderName").value],
        ["Email", document.getElementById("holderEmail").value],
        ["Phone", document.getElementById("holderPhone").value || "Not provided"],
        ["Policy Type", document.getElementById("policyType").value],
        ["Coverage", money(document.getElementById("coverageAmount").value)],
        ["Annual Premium", money(document.getElementById("premiumAmount").value)],
        ["Start Date", formatDate(document.getElementById("startDate").value)],
        ["End Date", formatDate(document.getElementById("endDate").value)]
    ];

    document.getElementById("reviewCard").innerHTML = values.map(([label, value]) => `
        <div class="review-item">
            <small>${escapeHTML(label)}</small>
            <strong>${escapeHTML(value)}</strong>
        </div>
    `).join("");
}

form.addEventListener("submit", event => {
    event.preventDefault();

    if (currentStep !== 3) return;

    const start = document.getElementById("startDate").value;
    const end = document.getElementById("endDate").value;

    if (new Date(end) <= new Date(start)) {
        showToast("Invalid policy dates.");
        return;
    }

    const policy = {
        id: `POL-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
        name: document.getElementById("holderName").value.trim(),
        email: document.getElementById("holderEmail").value.trim(),
        phone: document.getElementById("holderPhone").value.trim(),
        type: document.getElementById("policyType").value,
        coverage: Number(document.getElementById("coverageAmount").value),
        premium: Number(document.getElementById("premiumAmount").value),
        start,
        end,
        status: "Active"
    };

    if (!policy.name || !policy.email ||
        !Number.isFinite(policy.coverage) || policy.coverage <= 0 ||
        !Number.isFinite(policy.premium) || policy.premium <= 0) {
        showToast("Please check all policy details.");
        return;
    }

    policies.push(policy);

    saveData();
    form.reset();

    currentStep = 1;
    updateFormStep();
    refreshApp();

    navigateTo("policies");
    showToast("New insurance policy created successfully.");
});

/* ---------- RENEWALS ---------- */

function renderRenewals() {
    const container = document.getElementById("renewalTable");

    const renewalPolicies = policies.filter(policy =>
        ["Active", "Expired", "Renewed"].includes(policy.status)
    );

    if (!renewalPolicies.length) {
        container.innerHTML = `<tr><td colspan="6" class="empty-state">No renewal records found.</td></tr>`;
        return;
    }

    container.innerHTML = renewalPolicies.map(policy => `
        <tr>
            <td class="policy-id">${escapeHTML(policy.id)}</td>
            <td>${escapeHTML(policy.name)}</td>
            <td>${escapeHTML(policy.type)}</td>
            <td>${formatDate(policy.end)}</td>
            <td><span class="status ${getStatusClass(policy.status)}">${escapeHTML(policy.status)}</span></td>
            <td>
                <button class="action-btn" data-action="renew" data-id="${escapeHTML(policy.id)}">
                    <i class="fa-solid fa-arrows-rotate"></i> Renew
                </button>
            </td>
        </tr>
    `).join("");
}

/* ---------- ENDORSEMENTS ---------- */

function renderEndorsements() {
    const select = document.getElementById("endorsementPolicy");

    select.innerHTML = `
        <option value="">Select a policy</option>
        ${policies.filter(p => p.status === "Active").map(p => `
            <option value="${escapeHTML(p.id)}">${escapeHTML(p.id)} - ${escapeHTML(p.name)}</option>
        `).join("")}
    `;

    const container = document.getElementById("endorsementList");

    if (!endorsements.length) {
        container.innerHTML = `<div class="empty-state">No endorsements submitted yet.</div>`;
        return;
    }

    container.innerHTML = [...endorsements].reverse().map(item => `
        <div class="record-item">
            <strong>${escapeHTML(item.policyId)}</strong>
            <p>${escapeHTML(item.type)}</p>
            <p>${escapeHTML(item.description)}</p>
            <small>${escapeHTML(item.date)}</small>
        </div>
    `).join("");
}

document.getElementById("endorsementForm").addEventListener("submit", event => {
    event.preventDefault();

    const policyId = document.getElementById("endorsementPolicy").value;
    const description = document.getElementById("endorsementDescription").value.trim();

    if (!getPolicy(policyId) || !description) {
        showToast("Select a policy and enter a description.");
        return;
    }

    endorsements.push({
        id: Date.now(),
        policyId,
        type: document.getElementById("endorsementType").value,
        description,
        date: new Date().toLocaleDateString("en-IN")
    });

    saveData();
    event.target.reset();
    renderEndorsements();

    showToast("Endorsement submitted successfully.");
});

/* ---------- PREMIUM MANAGEMENT ---------- */

function renderPremiums() {
    const container = document.getElementById("premiumTable");

    if (!policies.length) {
        container.innerHTML = `<tr><td colspan="5" class="empty-state">No premium records found.</td></tr>`;
        return;
    }

    container.innerHTML = policies.map(policy => {
        const status = payments[policy.id] || "Pending";

        return `
            <tr>
                <td class="policy-id">${escapeHTML(policy.id)}</td>
                <td>${escapeHTML(policy.name)}</td>
                <td>${money(policy.premium)}</td>
                <td><span class="status ${status === "Paid" ? "status-active" : "status-pending"}">${status}</span></td>
                <td>
                    ${status !== "Paid" && policy.status !== "Cancelled" ? `
                        <button class="action-btn" data-action="pay" data-id="${escapeHTML(policy.id)}">
                            <i class="fa-solid fa-credit-card"></i> Mark Paid
                        </button>
                    ` : "—"}
                </td>
            </tr>
        `;
    }).join("");
}

/* ---------- REPORTS ---------- */

function renderReports() {
    const active = policies.filter(p => p.status === "Active").length;

    const coverage = policies
        .filter(p => p.status !== "Cancelled")
        .reduce((sum, p) => sum + Number(p.coverage), 0);

    const premium = policies
        .filter(p => p.status !== "Cancelled")
        .reduce((sum, p) => sum + Number(p.premium), 0);

    document.getElementById("reportTotal").textContent = policies.length;
    document.getElementById("reportActive").textContent = active;
    document.getElementById("reportCoverage").textContent = money(coverage);
    document.getElementById("reportPremium").textContent = money(premium);

    const types = [...new Set(policies.map(p => p.type))];

    document.getElementById("reportBreakdown").innerHTML =
        types.length ? types.map(type => {
            const count = policies.filter(p => p.type === type).length;
            const percent = policies.length
                ? Math.round(count / policies.length * 100)
                : 0;

            return `
                <div>
                    <div class="insight-top">
                        <span>${escapeHTML(type)}</span>
                        <span>${count} (${percent}%)</span>
                    </div>
                    <div class="progress-track">
                        <div class="progress-fill" style="width:${percent}%"></div>
                    </div>
                </div>
            `;
        }).join("") : `<div class="empty-state">No report data available.</div>`;
}

/* ---------- CSV EXPORT ---------- */

function exportCSV() {
    const headers = [
        "Policy ID",
        "Policyholder",
        "Email",
        "Phone",
        "Policy Type",
        "Coverage",
        "Premium",
        "Start Date",
        "End Date",
        "Status"
    ];

    const rows = policies.map(p => [
        p.id, p.name, p.email, p.phone, p.type,
        p.coverage, p.premium, p.start, p.end, p.status
    ]);

    const csvCell = value =>
        `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [
        headers.map(csvCell).join(","),
        ...rows.map(row => row.map(csvCell).join(","))
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = "PolicyPro-Policy-Report.csv";
    anchor.click();

    URL.revokeObjectURL(url);

    showToast("CSV report exported successfully.");
}

document.getElementById("exportBtn").addEventListener("click", exportCSV);
document.getElementById("reportExport").addEventListener("click", exportCSV);

/* ---------- THEME ---------- */

const themeToggle = document.getElementById("themeToggle");

if (localStorage.getItem("policypro_theme") === "dark") {
    document.body.classList.add("dark");
    themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
}

themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");

    const isDark = document.body.classList.contains("dark");

    localStorage.setItem("policypro_theme", isDark ? "dark" : "light");

    themeToggle.innerHTML = isDark
        ? '<i class="fa-solid fa-sun"></i>'
        : '<i class="fa-solid fa-moon"></i>';
});

/* ---------- OTHER BUTTONS ---------- */

document.getElementById("notificationBtn").addEventListener("click", () => {
    const pending = policies.filter(p => p.status === "Pending").length;
    showToast(`You have ${pending} pending policies.`);
});

document.getElementById("supportBtn").addEventListener("click", () => {
    alert("Support: mail@dataalcott.com");
});

document.getElementById("profileBtn").addEventListener("click", () => {
    showToast("Logged in as Administrator (demo mode).");
});

/* ---------- REFRESH ---------- */

function refreshApp() {
    renderDashboard();
    renderPolicies();
    renderRenewals();
    renderPremiums();
    renderReports();
    renderEndorsements();
}

/* ---------- INITIALIZATION ---------- */

document.addEventListener("DOMContentLoaded", () => {
    refreshApp();
    updateFormStep();

    const requestedPage = window.location.hash.replace("#", "");

    if (document.getElementById(requestedPage)) {
        navigateTo(requestedPage);
    } else {
        navigateTo("dashboard");
    }

    console.log("PolicyPro initialized successfully.");
});