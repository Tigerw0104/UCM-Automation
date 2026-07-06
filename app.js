"use strict";

const STORAGE_KEY = "ucm-automation-state-v1";

const ROLES = {
  dealer: "Dealer",
  operations: "Network Operations",
  ucm: "UCM Reviewer",
  finance: "Finance",
  admin: "Admin"
};

const STATUS = {
  draft: "Draft",
  pendingReview: "Pending UCM Review",
  rejected: "Rejected",
  approved: "Approved for Finance",
  financeProcessing: "Finance Processing",
  paid: "Paid"
};

const STATUS_CLASS = {
  [STATUS.draft]: "draft",
  [STATUS.pendingReview]: "pending-review",
  [STATUS.rejected]: "rejected",
  [STATUS.approved]: "approved",
  [STATUS.financeProcessing]: "finance-processing",
  [STATUS.paid]: "paid"
};

const CLAIM_FIELDS = [
  { id: "dealerCode", label: "Dealer Code", section: "Dealer Information" },
  { id: "dealershipName", label: "Dealership Name", section: "Dealer Information" },
  { id: "registeredInspectorName", label: "Registered Inspector Name", section: "Dealer Information" },
  { id: "newCarModel", label: "New Car Model", section: "Claim Information" },
  { id: "customerName", label: "Customer Name", section: "Claim Information" },
  { id: "customerIcNumber", label: "Customer IC Number", section: "Claim Information" },
  { id: "newCarRegistrationNumber", label: "New Car Registration Number", section: "Vehicle Information" },
  { id: "tradeInVehicleRegistrationNumber", label: "Trade-In Vehicle Registration Number", section: "Vehicle Information" },
  { id: "tradeInVehicleBrandModel", label: "Trade-In Vehicle Brand and Model", section: "Vehicle Information" },
  { id: "vehicleYearMake", label: "Vehicle Year Make", section: "Vehicle Information" },
  { id: "disposalInformation", label: "Disposal Information", section: "Disposal Information", type: "textarea" },
  { id: "tradeInSurrenderDate", label: "Trade-In Surrender Date", section: "Disposal Information", type: "date" }
];

const BASE_DOCUMENTS = [
  { id: "checklist", label: "Used Car Overtrade Support Submission Checklist", required: true },
  { id: "customerIcCopy", label: "Customer IC Copy", required: true },
  { id: "voc", label: "Vehicle Ownership Certificate (VOC)", required: true },
  { id: "eautoTransferSlip", label: "eAuto Ownership Transfer Slip", required: true },
  { id: "birthCertificate", label: "Birth Certificate", required: false, conditional: "parent_child" },
  { id: "marriageCertificate", label: "Marriage Certificate", required: false, conditional: "spouse" }
];

const MODEL_OPTIONS = [
  "Proton e.MAS 7 Prime",
  "Proton e.MAS 7 Premium",
  "Proton e.MAS Fleet"
];

const app = document.getElementById("app");

let state = loadState();
let ui = {
  view: state.currentUserId ? "dashboard" : "login",
  selectedDemo: "dealer@proton-emas.my",
  selectedClaimId: null,
  statusFilter: "All",
  search: "",
  toast: null,
  form: createBlankForm(),
  validationErrors: [],
  aiPreview: null,
  reviewNote: "",
  financeNote: "",
  payoutAmount: "",
  penaltyCreditNote: ""
};

render();

function loadState() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return seedState();

  try {
    const parsed = JSON.parse(stored);
    return {
      ...seedState(),
      ...parsed
    };
  } catch (error) {
    console.warn("Unable to load local state", error);
    return seedState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function seedState() {
  const now = new Date();
  const daysAgo = days => new Date(now.getTime() - days * 86400000).toISOString();
  const users = [
    {
      id: "dealer-city",
      email: "dealer@proton-emas.my",
      password: "dealer123",
      name: "City e.MAS Motors",
      role: "dealer",
      dealerCode: "D-EMAS-001",
      dealershipName: "City e.MAS Motors"
    },
    {
      id: "dealer-north",
      email: "northdealer@proton-emas.my",
      password: "dealer123",
      name: "North Star e.MAS",
      role: "dealer",
      dealerCode: "D-EMAS-017",
      dealershipName: "North Star e.MAS"
    },
    {
      id: "ops-user",
      email: "ops@proton-emas.my",
      password: "ops123",
      name: "Network Operations",
      role: "operations"
    },
    {
      id: "ucm-user",
      email: "ucm@proton-emas.my",
      password: "ucm123",
      name: "UCM Compliance",
      role: "ucm"
    },
    {
      id: "finance-user",
      email: "finance@proton-emas.my",
      password: "finance123",
      name: "Finance Payout",
      role: "finance"
    }
  ];

  const sampleDocs = {
    checklist: fileMeta("signed-checklist-ucm-2026-0001.pdf", "application/pdf", 192400),
    customerIcCopy: fileMeta("customer-ic-aisha-tan.png", "image/png", 81200),
    voc: fileMeta("voc-vjt2188.pdf", "application/pdf", 143300),
    eautoTransferSlip: fileMeta("signed-eauto-transfer-vjt2188.pdf", "application/pdf", 167200)
  };

  const claims = [
    {
      id: "UCM-2026-0001",
      dealerId: "dealer-city",
      status: STATUS.pendingReview,
      createdAt: daysAgo(3),
      submittedAt: daysAgo(3),
      updatedAt: daysAgo(1),
      assignedTo: "UCM Compliance",
      data: {
        dealerCode: "D-EMAS-001",
        dealershipName: "City e.MAS Motors",
        registeredInspectorName: "Lim Wei Shen",
        newCarModel: "Proton e.MAS 7 Premium",
        customerName: "Aisha Tan",
        customerIcNumber: "900101105566",
        newCarRegistrationNumber: "VJT 2188",
        tradeInVehicleRegistrationNumber: "WXY 8484",
        tradeInVehicleBrandModel: "Honda City 1.5",
        vehicleYearMake: "2018",
        disposalInformation: "Vehicle surrendered to approved used car partner.",
        tradeInSurrenderDate: "2026-05-10",
        familyRegistration: "No",
        familyRelationship: "Self"
      },
      documents: sampleDocs,
      ai: {
        score: 92,
        result: "Passed",
        completedAt: daysAgo(3),
        findings: [
          finding("success", "Mandatory document package is complete."),
          finding("success", "Customer and vehicle identifiers are consistent across claim metadata."),
          finding("success", "No duplicate active submission detected.")
        ]
      },
      payoutAmount: 0,
      penaltyCreditNote: 0
    },
    {
      id: "UCM-2026-0002",
      dealerId: "dealer-city",
      status: STATUS.approved,
      createdAt: daysAgo(8),
      submittedAt: daysAgo(8),
      updatedAt: daysAgo(2),
      assignedTo: "Finance Payout",
      data: {
        dealerCode: "D-EMAS-001",
        dealershipName: "City e.MAS Motors",
        registeredInspectorName: "Lim Wei Shen",
        newCarModel: "Proton e.MAS 7 Prime",
        customerName: "Daniel Wong",
        customerIcNumber: "851012145512",
        newCarRegistrationNumber: "VCB 9021",
        tradeInVehicleRegistrationNumber: "BKS 2291",
        tradeInVehicleBrandModel: "Toyota Vios 1.5G",
        vehicleYearMake: "2017",
        disposalInformation: "Sold through approved trade-in channel.",
        tradeInSurrenderDate: "2026-05-04",
        familyRegistration: "No",
        familyRelationship: "Self"
      },
      documents: sampleDocs,
      ai: {
        score: 88,
        result: "Passed with Warnings",
        completedAt: daysAgo(8),
        findings: [
          finding("success", "Required documents are available."),
          finding("warning", "One image is slightly compressed. Reviewer accepted after manual check."),
          finding("success", "No duplicate active submission detected.")
        ]
      },
      payoutAmount: 4500,
      penaltyCreditNote: 0
    },
    {
      id: "UCM-2026-0003",
      dealerId: "dealer-north",
      status: STATUS.rejected,
      createdAt: daysAgo(10),
      submittedAt: daysAgo(10),
      updatedAt: daysAgo(7),
      assignedTo: "UCM Compliance",
      data: {
        dealerCode: "D-EMAS-017",
        dealershipName: "North Star e.MAS",
        registeredInspectorName: "Nadia Kamarul",
        newCarModel: "Proton e.MAS 7 Prime",
        customerName: "Harith Lee",
        customerIcNumber: "920707075432",
        newCarRegistrationNumber: "QCE 7312",
        tradeInVehicleRegistrationNumber: "JHN 5510",
        tradeInVehicleBrandModel: "Perodua Myvi 1.5",
        vehicleYearMake: "2016",
        disposalInformation: "Pending dealer clarification.",
        tradeInSurrenderDate: "2026-05-02",
        familyRegistration: "Yes",
        familyRelationship: "Spouse"
      },
      documents: {
        checklist: fileMeta("signed-checklist-ucm-2026-0003.pdf", "application/pdf", 151000),
        customerIcCopy: fileMeta("customer-ic-harith.png", "image/png", 74000),
        voc: fileMeta("voc-jhn5510.pdf", "application/pdf", 132000),
        eautoTransferSlip: fileMeta("signed-eauto-jhn5510.pdf", "application/pdf", 142500)
      },
      ai: {
        score: 62,
        result: "Needs Manual Review",
        completedAt: daysAgo(10),
        findings: [
          finding("danger", "Marriage certificate is required for spouse registration but was not uploaded."),
          finding("warning", "Extended family support cannot be validated automatically.")
        ]
      },
      reviewDecision: "Rejected: missing marriage certificate for spouse registration.",
      payoutAmount: 0,
      penaltyCreditNote: 0
    }
  ];

  const audit = [
    auditEntry("System seeded demo claim UCM-2026-0001", "system", daysAgo(3), "UCM-2026-0001"),
    auditEntry("AI verification completed", "system", daysAgo(3), "UCM-2026-0001"),
    auditEntry("System seeded demo claim UCM-2026-0002", "system", daysAgo(8), "UCM-2026-0002"),
    auditEntry("UCM approved claim for finance payout", "UCM Compliance", daysAgo(2), "UCM-2026-0002"),
    auditEntry("Claim rejected due to missing spouse registration evidence", "UCM Compliance", daysAgo(7), "UCM-2026-0003")
  ];

  const notifications = [
    notification("dealer-city", "Claim submitted", "UCM-2026-0001 is pending UCM review.", "UCM-2026-0001", daysAgo(3), true),
    notification("dealer-city", "Claim approved", "UCM-2026-0002 has been approved and routed to Finance.", "UCM-2026-0002", daysAgo(2), true),
    notification("dealer-north", "Claim rejected", "UCM-2026-0003 requires correction before resubmission.", "UCM-2026-0003", daysAgo(7), false)
  ];

  return {
    currentUserId: null,
    users,
    claims,
    audit,
    notifications,
    nextClaimNumber: 4
  };
}

function fileMeta(name, type, size) {
  return {
    name,
    type,
    size,
    lastModified: new Date().toISOString(),
    accepted: isAcceptedFile(name, type)
  };
}

function finding(level, message) {
  return { id: cryptoId(), level, message };
}

function auditEntry(message, actor, at, claimId) {
  return {
    id: cryptoId(),
    message,
    actor,
    at,
    claimId
  };
}

function notification(userId, title, message, claimId, at, read) {
  return {
    id: cryptoId(),
    userId,
    title,
    message,
    claimId,
    at,
    read: Boolean(read)
  };
}

function createBlankForm(user = currentUser()) {
  return {
    mode: "new",
    editingClaimId: null,
    data: {
      dealerCode: user?.dealerCode || "",
      dealershipName: user?.dealershipName || "",
      registeredInspectorName: "",
      newCarModel: MODEL_OPTIONS[0],
      customerName: "",
      customerIcNumber: "",
      newCarRegistrationNumber: "",
      tradeInVehicleRegistrationNumber: "",
      tradeInVehicleBrandModel: "",
      vehicleYearMake: "",
      disposalInformation: "",
      tradeInSurrenderDate: "",
      familyRegistration: "No",
      familyRelationship: "Self"
    },
    documents: {}
  };
}

function currentUser() {
  return state.users.find(user => user.id === state.currentUserId) || null;
}

function render() {
  const user = currentUser();
  app.className = "app";
  app.innerHTML = user ? renderShell(user) : renderLogin();
  bindEvents();
  if (ui.toast) {
    window.clearTimeout(ui.toastTimer);
    ui.toastTimer = window.setTimeout(() => {
      ui.toast = null;
      render();
    }, 3600);
  }
}

function renderLogin() {
  const selected = state.users.find(user => user.email === ui.selectedDemo) || state.users[0];
  return `
    <main class="auth-page">
      <section class="auth-shell" aria-label="UCM login">
        <div class="auth-panel brand">
          <div>
            <div class="brand-mark">U</div>
            <h1 style="margin-top: 22px;">UCM Automation</h1>
            <p>Used car overtrade claim submission, verification, approval, payout tracking, and audit control.</p>
          </div>
          <div class="auth-meta">
            <span>Availability target: 99.5%</span>
            <span>Role-based access control</span>
            <span>PDPA-aware claim handling</span>
          </div>
        </div>
        <div class="auth-panel">
          <h2>Sign in</h2>
          <p style="color: var(--muted);">Use a demo account to enter the workflow.</p>
          <form class="auth-form" id="loginForm">
            <div class="demo-grid">
              ${state.users.map(user => `
                <button type="button" class="demo-account ${user.email === selected.email ? "active" : ""}" data-demo="${escapeHtml(user.email)}">
                  <strong>${escapeHtml(ROLES[user.role])}</strong>
                  <span>${escapeHtml(user.email)}</span>
                </button>
              `).join("")}
            </div>
            <div class="field">
              <label for="email">Email</label>
              <input class="input" id="email" name="email" type="email" value="${escapeHtml(selected.email)}" autocomplete="username">
            </div>
            <div class="field">
              <label for="password">Password</label>
              <input class="input" id="password" name="password" type="password" value="${escapeHtml(selected.password)}" autocomplete="current-password">
              <span class="field-help">Demo passwords are prefilled when an account is selected.</span>
            </div>
            <button class="btn primary" type="submit">Sign in</button>
          </form>
        </div>
      </section>
      ${renderToast()}
    </main>
  `;
}

function renderShell(user) {
  const page = getPageMeta(user, ui.view);
  return `
    <div class="shell">
      <aside class="sidebar">
        <div class="side-brand">
          <div class="brand-mark">U</div>
          <div class="brand-title">
            <strong>UCM Automation</strong>
            <span>Overtrade claims</span>
          </div>
        </div>
        <nav class="nav" aria-label="Main navigation">
          ${getNav(user).map(item => `
            <button class="nav-button ${ui.view === item.id ? "active" : ""}" data-view="${item.id}">
              <span class="nav-icon">${item.icon}</span>
              <span>${item.label}</span>
            </button>
          `).join("")}
        </nav>
        <div class="side-footer">
          <div class="user-mini">
            <strong>${escapeHtml(user.name)}</strong>
            <span>${escapeHtml(ROLES[user.role])}</span>
          </div>
          <button class="btn ghost" id="logoutBtn" type="button" style="width: 100%;">Sign out</button>
        </div>
      </aside>
      <main class="main">
        <header class="topbar">
          <div class="page-title">
            <h1>${page.title}</h1>
            <p>${page.subtitle}</p>
          </div>
          <div class="top-actions">${renderTopActions(user)}</div>
        </header>
        <section class="content">
          ${renderView(user)}
        </section>
      </main>
      ${renderToast()}
    </div>
  `;
}

function getNav(user) {
  if (user.role === "dealer") {
    return [
      { id: "dashboard", label: "Dashboard", icon: "D" },
      { id: "submit", label: "New Claim", icon: "+" },
      { id: "claims", label: "My Claims", icon: "C" },
      { id: "notifications", label: "Notifications", icon: "N" }
    ];
  }

  if (user.role === "finance") {
    return [
      { id: "dashboard", label: "Dashboard", icon: "D" },
      { id: "finance", label: "Finance Queue", icon: "$" },
      { id: "claims", label: "All Claims", icon: "C" },
      { id: "audit", label: "Audit Log", icon: "A" },
      { id: "notifications", label: "Notifications", icon: "N" }
    ];
  }

  return [
    { id: "dashboard", label: "Dashboard", icon: "D" },
    { id: "review", label: "Review Queue", icon: "R" },
    { id: "claims", label: "All Claims", icon: "C" },
    { id: "audit", label: "Audit Log", icon: "A" },
    { id: "notifications", label: "Notifications", icon: "N" }
  ];
}

function getPageMeta(user, view) {
  const meta = {
    dashboard: {
      title: user.role === "dealer" ? "Dealer Dashboard" : "Operations Dashboard",
      subtitle: user.role === "dealer" ? "Track submission status and required actions." : "Monitor claims, payouts, compliance, and turnaround time."
    },
    submit: { title: "New Claim", subtitle: "Submit an overtrade claim with mandatory documents." },
    claims: { title: user.role === "dealer" ? "My Claims" : "Claims", subtitle: "Search and inspect claim records." },
    review: { title: "Review Queue", subtitle: "Approve, reject, or route claims after AI verification." },
    finance: { title: "Finance Queue", subtitle: "Process approved payouts and penalty credit notes." },
    audit: { title: "Audit Log", subtitle: "Review system activity and approval traceability." },
    notifications: { title: "Notifications", subtitle: "Automated email-style updates for claim events." }
  };
  return meta[view] || meta.dashboard;
}

function renderTopActions(user) {
  const unread = notificationsForUser(user).filter(item => !item.read).length;
  const parts = [];
  if (user.role === "dealer") {
    parts.push(`<button class="btn primary" data-view="submit" type="button">+ New Claim</button>`);
  }
  parts.push(`<button class="btn ghost" data-view="notifications" type="button">Notifications ${unread ? `<span class="pill danger">${unread}</span>` : ""}</button>`);
  return parts.join("");
}

function renderView(user) {
  if (ui.view === "submit") return renderSubmit(user);
  if (ui.view === "claims") return renderClaims(user, claimsForUser(user));
  if (ui.view === "review") return renderClaims(user, reviewClaims(), "review");
  if (ui.view === "finance") return renderClaims(user, financeClaims(), "finance");
  if (ui.view === "audit") return renderAudit();
  if (ui.view === "notifications") return renderNotifications(user);
  return renderDashboard(user);
}

function renderDashboard(user) {
  const claims = claimsForUser(user);
  const metrics = calculateMetrics(claims);
  const statusCounts = statusBreakdown(claims);
  const recent = claims.slice().sort(byUpdatedDesc).slice(0, 5);

  return `
    <section class="grid-4">
      ${renderMetric("Total Claims", metrics.total, `${metrics.active} active claims`)}
      ${renderMetric("Pending Review", metrics.pendingReview, "Awaiting UCM decision")}
      ${renderMetric("Paid Claims", metrics.paid, `${money(metrics.payoutTotal)} total payout`)}
      ${renderMetric("Compliance Pass", `${metrics.complianceRate}%`, "AI pass or accepted warnings")}
    </section>
    <section class="split">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Status Tracking</h2>
            <p>Current position of claims in the workflow.</p>
          </div>
        </div>
        <div class="panel-body">
          ${renderBarList(statusCounts)}
        </div>
      </div>
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Turnaround</h2>
            <p>Target: below 14 days end to end.</p>
          </div>
        </div>
        <div class="panel-body">
          <div class="metric" style="min-height: 140px;">
            <span>Average Processing Age</span>
            <strong>${metrics.averageAgeDays} days</strong>
            <small>${metrics.withinTarget}% of active claims are within the 14-day target.</small>
          </div>
        </div>
      </div>
    </section>
    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Recent Claims</h2>
          <p>Latest claim activity for your role.</p>
        </div>
      </div>
      <div class="panel-body">
        ${recent.length ? renderClaimsTable(recent) : renderEmpty("No claims available.")}
      </div>
    </section>
  `;
}

function renderMetric(label, value, hint) {
  return `
    <div class="metric">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(String(value))}</strong>
      <small>${escapeHtml(hint)}</small>
    </div>
  `;
}

function renderBarList(rows) {
  const total = rows.reduce((sum, row) => sum + row.value, 0) || 1;
  return `
    <div class="bar-list">
      ${rows.map(row => `
        <div class="bar-row">
          <div class="bar-label">${escapeHtml(row.label)}</div>
          <div class="bar-track"><div class="bar-fill" style="width: ${Math.round(row.value / total * 100)}%;"></div></div>
          <strong>${row.value}</strong>
        </div>
      `).join("")}
    </div>
  `;
}

function renderSubmit(user) {
  if (user.role !== "dealer") {
    return renderEmpty("Only dealer users can submit claims.");
  }

  const errorsByField = groupErrors(ui.validationErrors);
  const requiredDocs = getRequiredDocuments(ui.form.data);

  return `
    <form class="panel" id="claimForm">
      <div class="panel-head">
        <div>
          <h2>${ui.form.mode === "edit" ? "Edit Draft" : "Claim Submission"}</h2>
          <p>Mandatory fields and documents must be complete before submission.</p>
        </div>
        <span class="pill info">Dealer Self-Service</span>
      </div>
      <div class="panel-body">
        ${renderFormSection("Dealer Information", CLAIM_FIELDS.filter(field => field.section === "Dealer Information"), errorsByField)}
        ${renderFormSection("Claim Information", CLAIM_FIELDS.filter(field => field.section === "Claim Information"), errorsByField)}
        ${renderFormSection("Vehicle Information", CLAIM_FIELDS.filter(field => field.section === "Vehicle Information"), errorsByField)}
        ${renderFormSection("Disposal Information", CLAIM_FIELDS.filter(field => field.section === "Disposal Information"), errorsByField)}
        ${renderFamilySection(errorsByField)}
        <section class="form-section">
          <div>
            <h3 class="section-title">Required Documents</h3>
            <p class="section-subtitle">Accepted formats: PDF, JPEG, PNG.</p>
          </div>
          <div class="upload-grid">
            ${BASE_DOCUMENTS.map(doc => renderUploadRow(doc, requiredDocs.some(required => required.id === doc.id), errorsByField)).join("")}
          </div>
        </section>
        <section class="form-section">
          <div class="split">
            <div>
              <h3 class="section-title">AI Verification</h3>
              <p class="section-subtitle">Pre-check validates completeness, file quality, consistency, and duplicate risk.</p>
              ${ui.aiPreview ? renderAiResult(ui.aiPreview) : `<div class="alert info"><strong>No pre-check yet</strong><span>Run pre-check to preview document verification before submitting.</span></div>`}
            </div>
            <div>
              ${ui.validationErrors.length ? renderValidationSummary(ui.validationErrors) : `<div class="alert success"><strong>Form state</strong><span>No blocking validation errors currently shown.</span></div>`}
            </div>
          </div>
        </section>
        <div class="form-actions">
          <button class="btn ghost" type="button" id="resetFormBtn">Reset</button>
          <button class="btn" type="button" id="saveDraftBtn">Save Draft</button>
          <button class="btn" type="button" id="precheckBtn">Run Pre-check</button>
          <button class="btn primary" type="submit">Submit Claim</button>
        </div>
      </div>
    </form>
  `;
}

function renderFormSection(title, fields, errorsByField) {
  return `
    <section class="form-section">
      <h3 class="section-title">${escapeHtml(title)}</h3>
      <div class="grid-2">
        ${fields.map(field => renderField(field, errorsByField[field.id])).join("")}
      </div>
    </section>
  `;
}

function renderField(field, errors) {
  const value = ui.form.data[field.id] || "";
  if (field.id === "newCarModel") {
    return `
      <div class="field">
        <label for="${field.id}">${requiredMark()}${field.label}</label>
        <select class="select" id="${field.id}" name="${field.id}">
          ${MODEL_OPTIONS.map(option => `<option value="${escapeHtml(option)}" ${option === value ? "selected" : ""}>${escapeHtml(option)}</option>`).join("")}
        </select>
        ${renderFieldErrors(errors)}
      </div>
    `;
  }

  const input = field.type === "textarea"
    ? `<textarea class="textarea" id="${field.id}" name="${field.id}">${escapeHtml(value)}</textarea>`
    : `<input class="input" id="${field.id}" name="${field.id}" type="${field.type || "text"}" value="${escapeHtml(value)}">`;

  return `
    <div class="field">
      <label for="${field.id}">${requiredMark()}${field.label}</label>
      ${input}
      ${renderFieldErrors(errors)}
    </div>
  `;
}

function renderFamilySection(errorsByField) {
  const data = ui.form.data;
  return `
    <section class="form-section">
      <div>
        <h3 class="section-title">Extended Family Registration</h3>
        <p class="section-subtitle">Supporting documents become mandatory when the trade-in registration is under a family member.</p>
      </div>
      <div class="grid-2">
        <div class="field">
          <label for="familyRegistration">${requiredMark()}Family Registration</label>
          <select class="select" id="familyRegistration" name="familyRegistration">
            <option value="No" ${data.familyRegistration === "No" ? "selected" : ""}>No</option>
            <option value="Yes" ${data.familyRegistration === "Yes" ? "selected" : ""}>Yes</option>
          </select>
          ${renderFieldErrors(errorsByField.familyRegistration)}
        </div>
        <div class="field">
          <label for="familyRelationship">${requiredMark()}Relationship</label>
          <select class="select" id="familyRelationship" name="familyRelationship">
            ${["Self", "Spouse", "Parent", "Child"].map(option => `<option value="${option}" ${data.familyRelationship === option ? "selected" : ""}>${option}</option>`).join("")}
          </select>
          ${renderFieldErrors(errorsByField.familyRelationship)}
        </div>
      </div>
    </section>
  `;
}

function renderUploadRow(doc, isRequired, errorsByField) {
  const file = ui.form.documents[doc.id];
  const conditional = doc.conditional && !isRequired ? "Conditional" : isRequired ? "Mandatory" : "If applicable";
  return `
    <div class="upload-row">
      <div class="upload-label">
        <strong>${isRequired ? requiredMark() : ""}${escapeHtml(doc.label)}</strong>
        <span>${conditional}</span>
        ${renderFieldErrors(errorsByField[`doc:${doc.id}`])}
      </div>
      <div class="file-box">
        ${file ? `<span class="file-name">${escapeHtml(file.name)} (${formatBytes(file.size)})</span>` : `<span class="file-name">No file selected</span>`}
        <label class="btn small ghost">
          Choose
          <input class="hidden doc-input" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" data-doc-id="${doc.id}">
        </label>
        ${file ? `<button class="btn small" type="button" data-remove-doc="${doc.id}">Remove</button>` : ""}
      </div>
    </div>
  `;
}

function renderFieldErrors(errors = []) {
  return errors.length ? errors.map(error => `<span class="error-text">${escapeHtml(error.message)}</span>`).join("") : "";
}

function renderValidationSummary(errors) {
  return `
    <div class="alert danger">
      <strong>${errors.length} blocking item${errors.length === 1 ? "" : "s"}</strong>
      ${errors.slice(0, 6).map(error => `<span>${escapeHtml(error.message)}</span>`).join("")}
      ${errors.length > 6 ? `<span>Review the highlighted fields for remaining items.</span>` : ""}
    </div>
  `;
}

function requiredMark() {
  return `<span class="required-dot" aria-hidden="true"></span>`;
}

function renderClaims(user, claims, queueType = "all") {
  const filtered = filterClaims(claims);
  const selected = ui.selectedClaimId
    ? state.claims.find(claim => claim.id === ui.selectedClaimId && claims.some(item => item.id === claim.id))
    : null;

  return `
    <section class="claim-grid">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>${queueType === "review" ? "Claims Ready for Review" : queueType === "finance" ? "Approved Claims" : "Claim Records"}</h2>
            <p>${filtered.length} record${filtered.length === 1 ? "" : "s"} shown.</p>
          </div>
        </div>
        <div class="panel-body">
          ${renderClaimFilters()}
          <div style="height: 14px;"></div>
          ${filtered.length ? renderClaimsTable(filtered) : renderEmpty("No claims match the current filters.")}
        </div>
      </div>
      <aside>
        ${selected ? renderClaimDetail(user, selected) : renderEmpty("Select a claim to view details.")}
      </aside>
    </section>
  `;
}

function renderClaimFilters() {
  const statuses = ["All", ...Object.values(STATUS)];
  return `
    <div class="toolbar">
      <div class="segmented">
        ${statuses.map(status => `<button class="segment ${ui.statusFilter === status ? "active" : ""}" type="button" data-status-filter="${escapeHtml(status)}">${escapeHtml(status === "Pending UCM Review" ? "Pending" : status)}</button>`).join("")}
      </div>
      <input class="input" id="claimSearch" style="max-width: 280px;" value="${escapeHtml(ui.search)}" placeholder="Search claim, dealer, customer, plate">
    </div>
  `;
}

function renderClaimsTable(claims) {
  return `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Claim ID</th>
            <th>Dealer</th>
            <th>Customer</th>
            <th>Status</th>
            <th>AI</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          ${claims.map(claim => `
            <tr class="row-click" data-select-claim="${claim.id}">
              <td><strong>${escapeHtml(claim.id)}</strong></td>
              <td>${escapeHtml(claim.data.dealershipName || "-")}</td>
              <td>${escapeHtml(claim.data.customerName || "-")}<br><span class="doc-meta">${escapeHtml(claim.data.newCarRegistrationNumber || "-")}</span></td>
              <td>${renderStatus(claim.status)}</td>
              <td>${renderAiBadge(claim.ai)}</td>
              <td>${formatDate(claim.updatedAt || claim.createdAt)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderStatus(status) {
  return `<span class="status ${STATUS_CLASS[status] || "draft"}">${escapeHtml(status)}</span>`;
}

function renderAiBadge(ai) {
  if (!ai) return `<span class="pill neutral">Not Run</span>`;
  const level = ai.result === "Passed" ? "success" : ai.result === "Needs Manual Review" ? "warning" : "info";
  return `<span class="pill ${level}">${escapeHtml(ai.score)} / ${escapeHtml(ai.result)}</span>`;
}

function renderClaimDetail(user, claim) {
  return `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2>${escapeHtml(claim.id)}</h2>
          <p>${escapeHtml(claim.data.customerName || "Unnamed customer")}</p>
        </div>
        ${renderStatus(claim.status)}
      </div>
      <div class="panel-body">
        <div class="detail-list">
          ${CLAIM_FIELDS.map(field => `
            <div class="detail-item">
              <span>${escapeHtml(field.label)}</span>
              <strong>${escapeHtml(claim.data[field.id] || "-")}</strong>
            </div>
          `).join("")}
          <div class="detail-item">
            <span>Family Registration</span>
            <strong>${escapeHtml(claim.data.familyRegistration || "No")} / ${escapeHtml(claim.data.familyRelationship || "Self")}</strong>
          </div>
          <div class="detail-item">
            <span>Payout</span>
            <strong>${money(claim.payoutAmount || 0)}</strong>
          </div>
        </div>
        <div style="height: 18px;"></div>
        <h3 class="section-title">Documents</h3>
        <div style="height: 10px;"></div>
        ${renderDocuments(claim)}
        <div style="height: 18px;"></div>
        <h3 class="section-title">AI Result</h3>
        <div style="height: 10px;"></div>
        ${claim.ai ? renderAiResult(claim.ai) : `<div class="alert warning"><strong>AI verification not completed</strong><span>This claim has not been submitted for AI verification.</span></div>`}
        <div style="height: 18px;"></div>
        ${renderWorkflowActions(user, claim)}
        <div style="height: 18px;"></div>
        <h3 class="section-title">Activity</h3>
        <div style="height: 10px;"></div>
        ${renderClaimTimeline(claim.id)}
      </div>
    </div>
  `;
}

function renderDocuments(claim) {
  const docs = getRequiredDocuments(claim.data);
  return `
    <div class="doc-list">
      ${BASE_DOCUMENTS.map(doc => {
        const uploaded = claim.documents[doc.id];
        const required = docs.some(requiredDoc => requiredDoc.id === doc.id);
        return `
          <div class="doc-item">
            <div class="doc-top">
              <div class="doc-name">${escapeHtml(doc.label)}</div>
              ${uploaded ? `<span class="pill success">Uploaded</span>` : required ? `<span class="pill danger">Missing</span>` : `<span class="pill neutral">Not Required</span>`}
            </div>
            <div class="doc-meta">${uploaded ? `${escapeHtml(uploaded.name)} - ${formatBytes(uploaded.size)}` : "No file metadata available."}</div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function renderAiResult(ai) {
  const level = ai.result === "Passed" ? "success" : ai.result === "Needs Manual Review" ? "warning" : "info";
  return `
    <div class="split">
      <div class="alert ${level}">
        <strong>${escapeHtml(ai.result)}</strong>
        <span>Score: ${escapeHtml(String(ai.score))}. Completed ${ai.completedAt ? formatDate(ai.completedAt) : "in preview"}.</span>
      </div>
      <div class="finding-list">
        ${(ai.findings || []).map(item => `
          <div class="finding-item">
            <span class="pill ${item.level === "danger" ? "danger" : item.level === "warning" ? "warning" : "success"}">${escapeHtml(item.level)}</span>
            <strong>${escapeHtml(item.message)}</strong>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function renderWorkflowActions(user, claim) {
  if (user.role === "dealer") {
    if (claim.status === STATUS.draft) {
      return `
        <div class="alert info">
          <strong>Draft actions</strong>
          <span>Continue editing or submit when all mandatory documents are ready.</span>
          <div class="toolbar">
            <button class="btn" type="button" data-edit-draft="${claim.id}">Edit Draft</button>
            <button class="btn primary" type="button" data-submit-draft="${claim.id}">Submit Draft</button>
          </div>
        </div>
      `;
    }

    if (claim.status === STATUS.rejected) {
      return `
        <div class="alert danger">
          <strong>Dealer action required</strong>
          <span>${escapeHtml(claim.reviewDecision || "Please correct the submission and resubmit.")}</span>
          <button class="btn" type="button" data-copy-claim="${claim.id}">Create Corrected Claim</button>
        </div>
      `;
    }

    return `<div class="alert info"><strong>Status notification</strong><span>The dealer has been notified automatically for the latest claim event.</span></div>`;
  }

  if ((user.role === "ucm" || user.role === "operations") && claim.status === STATUS.pendingReview) {
    return `
      <div class="alert info">
        <strong>Review decision</strong>
        <span>Approve compliant claims or reject with a dealer-facing reason.</span>
        <textarea class="textarea" id="reviewNote" placeholder="Review note">${escapeHtml(ui.reviewNote)}</textarea>
        <div class="toolbar">
          <button class="btn success" type="button" data-approve-claim="${claim.id}">Approve for Finance</button>
          <button class="btn danger" type="button" data-reject-claim="${claim.id}">Reject Claim</button>
        </div>
      </div>
    `;
  }

  if (user.role === "finance" && (claim.status === STATUS.approved || claim.status === STATUS.financeProcessing)) {
    return `
      <div class="alert info">
        <strong>Finance processing</strong>
        <span>Record payout amount and penalty credit note before closing the claim.</span>
        <div class="grid-2">
          <div class="field">
            <label for="payoutAmount">Payout Amount</label>
            <input class="input" id="payoutAmount" type="number" min="0" value="${escapeHtml(String(ui.payoutAmount || claim.payoutAmount || ""))}">
          </div>
          <div class="field">
            <label for="penaltyCreditNote">Penalty Credit Note</label>
            <input class="input" id="penaltyCreditNote" type="number" min="0" value="${escapeHtml(String(ui.penaltyCreditNote || claim.penaltyCreditNote || ""))}">
          </div>
        </div>
        <textarea class="textarea" id="financeNote" placeholder="Finance note">${escapeHtml(ui.financeNote)}</textarea>
        <div class="toolbar">
          ${claim.status === STATUS.approved ? `<button class="btn" type="button" data-start-finance="${claim.id}">Start Processing</button>` : ""}
          <button class="btn success" type="button" data-mark-paid="${claim.id}">Mark Paid</button>
        </div>
      </div>
    `;
  }

  return `<div class="alert info"><strong>No action required</strong><span>This claim is outside your current action queue.</span></div>`;
}

function renderClaimTimeline(claimId) {
  const rows = state.audit.filter(item => item.claimId === claimId).sort((a, b) => new Date(b.at) - new Date(a.at));
  if (!rows.length) return renderEmpty("No activity recorded.");
  return `
    <div class="timeline">
      ${rows.map(row => `
        <div class="timeline-item">
          <strong>${escapeHtml(row.message)}</strong>
          <span class="timeline-meta">${formatDateTime(row.at)} by ${escapeHtml(row.actor)}</span>
        </div>
      `).join("")}
    </div>
  `;
}

function renderAudit() {
  const rows = state.audit.slice().sort((a, b) => new Date(b.at) - new Date(a.at));
  return `
    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Audit Events</h2>
          <p>${rows.length} recorded activities.</p>
        </div>
      </div>
      <div class="panel-body">
        <div class="timeline">
          ${rows.map(row => `
            <div class="timeline-item">
              <strong>${escapeHtml(row.message)}</strong>
              <span class="timeline-meta">${row.claimId ? `${escapeHtml(row.claimId)} - ` : ""}${formatDateTime(row.at)} by ${escapeHtml(row.actor)}</span>
            </div>
          `).join("")}
        </div>
      </div>
    </section>
  `;
}

function renderNotifications(user) {
  const rows = notificationsForUser(user).sort((a, b) => new Date(b.at) - new Date(a.at));
  return `
    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>Notifications</h2>
          <p>Automated email-style notices for submissions, approvals, rejections, and payouts.</p>
        </div>
        <button class="btn ghost" type="button" id="markNotificationsRead">Mark all read</button>
      </div>
      <div class="panel-body">
        ${rows.length ? `
          <div class="notification-list">
            ${rows.map(item => `
              <div class="notification-item">
                <div class="notification-top">
                  <div class="notification-title">${escapeHtml(item.title)}</div>
                  <span class="pill ${item.read ? "neutral" : "info"}">${item.read ? "Read" : "New"}</span>
                </div>
                <div>${escapeHtml(item.message)}</div>
                <div class="notification-meta">${escapeHtml(item.claimId || "General")} - ${formatDateTime(item.at)}</div>
              </div>
            `).join("")}
          </div>
        ` : renderEmpty("No notifications yet.")}
      </div>
    </section>
  `;
}

function renderEmpty(message) {
  return `<div class="empty">${escapeHtml(message)}</div>`;
}

function renderToast() {
  if (!ui.toast) return "";
  return `
    <div class="toast" role="status">
      <strong>${escapeHtml(ui.toast.title)}</strong>
      <span>${escapeHtml(ui.toast.message)}</span>
    </div>
  `;
}

function bindEvents() {
  document.querySelectorAll("[data-demo]").forEach(button => {
    button.addEventListener("click", () => {
      const user = state.users.find(item => item.email === button.dataset.demo);
      ui.selectedDemo = user.email;
      render();
    });
  });

  document.getElementById("loginForm")?.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") || "").trim().toLowerCase();
    const password = String(data.get("password") || "");
    const user = state.users.find(item => item.email.toLowerCase() === email && item.password === password);
    if (!user) {
      showToast("Sign in failed", "Check the selected demo account and password.");
      return;
    }
    state.currentUserId = user.id;
    ui.view = "dashboard";
    ui.form = createBlankForm(user);
    addAudit(`Signed in as ${ROLES[user.role]}`, user.name);
    saveState();
    render();
  });

  document.querySelectorAll("[data-view]").forEach(button => {
    button.addEventListener("click", () => {
      ui.view = button.dataset.view;
      ui.selectedClaimId = null;
      ui.validationErrors = [];
      ui.aiPreview = null;
      render();
    });
  });

  document.getElementById("logoutBtn")?.addEventListener("click", () => {
    state.currentUserId = null;
    ui.view = "login";
    saveState();
    render();
  });

  document.querySelectorAll("[data-status-filter]").forEach(button => {
    button.addEventListener("click", () => {
      ui.statusFilter = button.dataset.statusFilter;
      render();
    });
  });

  document.getElementById("claimSearch")?.addEventListener("input", event => {
    ui.search = event.target.value;
    render();
  });

  document.querySelectorAll("[data-select-claim]").forEach(row => {
    row.addEventListener("click", () => {
      ui.selectedClaimId = row.dataset.selectClaim;
      ui.reviewNote = "";
      ui.financeNote = "";
      render();
    });
  });

  const claimForm = document.getElementById("claimForm");
  claimForm?.addEventListener("input", updateFormFromDom);
  claimForm?.addEventListener("change", updateFormFromDom);
  claimForm?.addEventListener("submit", event => {
    event.preventDefault();
    updateFormFromDom();
    submitClaim();
  });

  document.querySelectorAll(".doc-input").forEach(input => {
    input.addEventListener("change", event => {
      const file = event.target.files[0];
      if (!file) return;
      ui.form.documents[input.dataset.docId] = fileMeta(file.name, file.type, file.size);
      ui.aiPreview = null;
      render();
    });
  });

  document.querySelectorAll("[data-remove-doc]").forEach(button => {
    button.addEventListener("click", () => {
      delete ui.form.documents[button.dataset.removeDoc];
      ui.aiPreview = null;
      render();
    });
  });

  document.getElementById("saveDraftBtn")?.addEventListener("click", () => {
    updateFormFromDom();
    saveDraft();
  });

  document.getElementById("precheckBtn")?.addEventListener("click", () => {
    updateFormFromDom();
    ui.validationErrors = validateForm(ui.form, { strictDocuments: true });
    ui.aiPreview = runAiVerification(ui.form, ui.form.mode === "edit" ? ui.form.editingClaimId : null);
    render();
  });

  document.getElementById("resetFormBtn")?.addEventListener("click", () => {
    ui.form = createBlankForm(currentUser());
    ui.validationErrors = [];
    ui.aiPreview = null;
    render();
  });

  document.querySelectorAll("[data-edit-draft]").forEach(button => {
    button.addEventListener("click", () => editDraft(button.dataset.editDraft));
  });

  document.querySelectorAll("[data-submit-draft]").forEach(button => {
    button.addEventListener("click", () => submitDraft(button.dataset.submitDraft));
  });

  document.querySelectorAll("[data-copy-claim]").forEach(button => {
    button.addEventListener("click", () => copyClaim(button.dataset.copyClaim));
  });

  document.querySelectorAll("[data-approve-claim]").forEach(button => {
    button.addEventListener("click", () => approveClaim(button.dataset.approveClaim));
  });

  document.querySelectorAll("[data-reject-claim]").forEach(button => {
    button.addEventListener("click", () => rejectClaim(button.dataset.rejectClaim));
  });

  document.querySelectorAll("[data-start-finance]").forEach(button => {
    button.addEventListener("click", () => startFinance(button.dataset.startFinance));
  });

  document.querySelectorAll("[data-mark-paid]").forEach(button => {
    button.addEventListener("click", () => markPaid(button.dataset.markPaid));
  });

  document.getElementById("markNotificationsRead")?.addEventListener("click", () => {
    const user = currentUser();
    state.notifications = state.notifications.map(item => item.userId === user.id ? { ...item, read: true } : item);
    saveState();
    render();
  });
}

function updateFormFromDom() {
  const form = document.getElementById("claimForm");
  if (!form) return;
  const data = new FormData(form);
  CLAIM_FIELDS.forEach(field => {
    ui.form.data[field.id] = String(data.get(field.id) || "").trim();
  });
  ui.form.data.familyRegistration = String(data.get("familyRegistration") || "No");
  ui.form.data.familyRelationship = String(data.get("familyRelationship") || "Self");
  if (ui.form.data.familyRegistration === "No") {
    ui.form.data.familyRelationship = "Self";
  }
  ui.aiPreview = null;
}

function saveDraft() {
  const user = currentUser();
  const now = new Date().toISOString();
  const isEdit = ui.form.mode === "edit" && ui.form.editingClaimId;
  const claimId = isEdit ? ui.form.editingClaimId : nextClaimId();
  const claim = {
    id: claimId,
    dealerId: user.id,
    status: STATUS.draft,
    createdAt: isEdit ? findClaim(claimId).createdAt : now,
    updatedAt: now,
    data: { ...ui.form.data },
    documents: { ...ui.form.documents },
    ai: null,
    payoutAmount: 0,
    penaltyCreditNote: 0
  };

  upsertClaim(claim);
  addAudit(isEdit ? "Dealer updated draft claim" : "Dealer saved draft claim", user.name, claimId);
  saveState();
  showToast("Draft saved", `${claimId} is saved locally.`);
  ui.selectedClaimId = claimId;
  ui.view = "claims";
  render();
}

function submitClaim() {
  const user = currentUser();
  const isEdit = ui.form.mode === "edit" && ui.form.editingClaimId;
  const existingClaimId = isEdit ? ui.form.editingClaimId : null;
  ui.validationErrors = validateForm(ui.form, { strictDocuments: true });
  ui.aiPreview = runAiVerification(ui.form, existingClaimId);
  if (ui.validationErrors.length) {
    showToast("Submission blocked", "Complete mandatory fields and documents before submitting.");
    render();
    return;
  }

  const now = new Date().toISOString();
  const claimId = isEdit ? ui.form.editingClaimId : nextClaimId();
  const claim = {
    id: claimId,
    dealerId: user.id,
    status: STATUS.pendingReview,
    createdAt: isEdit ? findClaim(claimId).createdAt : now,
    submittedAt: now,
    updatedAt: now,
    assignedTo: "UCM Compliance",
    data: { ...ui.form.data },
    documents: { ...ui.form.documents },
    ai: { ...ui.aiPreview, completedAt: now },
    payoutAmount: 0,
    penaltyCreditNote: 0
  };

  upsertClaim(claim);
  addAudit("Dealer submitted claim", user.name, claimId);
  addAudit("AI verification completed", "system", claimId);
  notify(user.id, "Claim submitted", `${claimId} is pending UCM review.`, claimId);
  notifyRole(["ucm", "operations"], "New claim ready for review", `${claimId} has completed AI verification.`, claimId);
  saveState();
  ui.form = createBlankForm(user);
  ui.validationErrors = [];
  ui.aiPreview = null;
  ui.selectedClaimId = claimId;
  ui.view = "claims";
  showToast("Claim submitted", `${claimId} routed to UCM review.`);
  render();
}

function submitDraft(claimId) {
  const claim = findClaim(claimId);
  if (!claim) return;
  ui.form = {
    mode: "edit",
    editingClaimId: claim.id,
    data: { ...claim.data },
    documents: { ...claim.documents }
  };
  submitClaim();
}

function editDraft(claimId) {
  const claim = findClaim(claimId);
  if (!claim) return;
  ui.form = {
    mode: "edit",
    editingClaimId: claim.id,
    data: { ...claim.data },
    documents: { ...claim.documents }
  };
  ui.view = "submit";
  ui.selectedClaimId = null;
  ui.validationErrors = [];
  ui.aiPreview = null;
  render();
}

function copyClaim(claimId) {
  const claim = findClaim(claimId);
  if (!claim) return;
  ui.form = {
    mode: "new",
    editingClaimId: null,
    data: {
      ...claim.data,
      newCarRegistrationNumber: "",
      tradeInVehicleRegistrationNumber: ""
    },
    documents: {}
  };
  ui.view = "submit";
  ui.selectedClaimId = null;
  ui.validationErrors = [];
  ui.aiPreview = null;
  render();
}

function approveClaim(claimId) {
  const user = currentUser();
  const claim = findClaim(claimId);
  if (!claim) return;
  const note = String(document.getElementById("reviewNote")?.value || ui.reviewNote || "Approved after review.").trim();
  claim.status = STATUS.approved;
  claim.updatedAt = new Date().toISOString();
  claim.assignedTo = "Finance Payout";
  claim.reviewDecision = note;
  addAudit(`UCM approved claim: ${note}`, user.name, claimId);
  notify(claim.dealerId, "Claim approved", `${claimId} has been approved and routed to Finance.`, claimId);
  notifyRole(["finance"], "Claim ready for payout", `${claimId} is approved for finance processing.`, claimId);
  saveState();
  showToast("Claim approved", `${claimId} routed to Finance.`);
  render();
}

function rejectClaim(claimId) {
  const user = currentUser();
  const claim = findClaim(claimId);
  if (!claim) return;
  const note = String(document.getElementById("reviewNote")?.value || ui.reviewNote || "Rejected. Please correct the claim package.").trim();
  claim.status = STATUS.rejected;
  claim.updatedAt = new Date().toISOString();
  claim.reviewDecision = note;
  addAudit(`UCM rejected claim: ${note}`, user.name, claimId);
  notify(claim.dealerId, "Claim rejected", `${claimId}: ${note}`, claimId);
  saveState();
  showToast("Claim rejected", "Dealer notification was generated.");
  render();
}

function startFinance(claimId) {
  const user = currentUser();
  const claim = findClaim(claimId);
  if (!claim) return;
  claim.status = STATUS.financeProcessing;
  claim.updatedAt = new Date().toISOString();
  addAudit("Finance started payout processing", user.name, claimId);
  notify(claim.dealerId, "Payout processing started", `${claimId} is now being processed by Finance.`, claimId);
  saveState();
  showToast("Processing started", `${claimId} moved to finance processing.`);
  render();
}

function markPaid(claimId) {
  const user = currentUser();
  const claim = findClaim(claimId);
  if (!claim) return;
  const payout = Number(document.getElementById("payoutAmount")?.value || claim.payoutAmount || 0);
  const penalty = Number(document.getElementById("penaltyCreditNote")?.value || claim.penaltyCreditNote || 0);
  const note = String(document.getElementById("financeNote")?.value || "Payout closed.").trim();
  claim.status = STATUS.paid;
  claim.payoutAmount = Math.max(0, payout);
  claim.penaltyCreditNote = Math.max(0, penalty);
  claim.financeDecision = note;
  claim.updatedAt = new Date().toISOString();
  addAudit(`Finance marked claim paid: ${note}`, user.name, claimId);
  notify(claim.dealerId, "Payout completed", `${claimId} has been paid. Payout: ${money(claim.payoutAmount)}.`, claimId);
  saveState();
  showToast("Payout completed", `${claimId} closed as paid.`);
  render();
}

function validateForm(form, options = {}) {
  const errors = [];
  CLAIM_FIELDS.forEach(field => {
    const value = String(form.data[field.id] || "").trim();
    if (!value) errors.push({ field: field.id, message: `${field.label} is required.` });
  });

  if (form.data.customerIcNumber && !/^\d{12}$/.test(form.data.customerIcNumber.replace(/\D/g, ""))) {
    errors.push({ field: "customerIcNumber", message: "Customer IC Number must contain 12 digits." });
  }

  const year = Number(form.data.vehicleYearMake);
  const currentYear = new Date().getFullYear();
  if (form.data.vehicleYearMake && (!Number.isInteger(year) || year < 1980 || year > currentYear)) {
    errors.push({ field: "vehicleYearMake", message: `Vehicle Year Make must be between 1980 and ${currentYear}.` });
  }

  if (form.data.tradeInSurrenderDate && new Date(form.data.tradeInSurrenderDate) > new Date()) {
    errors.push({ field: "tradeInSurrenderDate", message: "Trade-In Surrender Date cannot be in the future." });
  }

  if (form.data.familyRegistration === "Yes" && form.data.familyRelationship === "Self") {
    errors.push({ field: "familyRelationship", message: "Select a family relationship for extended family registration." });
  }

  if (options.strictDocuments) {
    getRequiredDocuments(form.data).forEach(doc => {
      if (!form.documents[doc.id]) {
        errors.push({ field: `doc:${doc.id}`, message: `${doc.label} is required.` });
      }
    });

    Object.entries(form.documents).forEach(([docId, doc]) => {
      const definition = BASE_DOCUMENTS.find(item => item.id === docId);
      if (!isAcceptedFile(doc.name, doc.type)) {
        errors.push({ field: `doc:${docId}`, message: `${definition?.label || doc.name} must be PDF, JPEG, or PNG.` });
      }
    });
  }

  return errors;
}

function runAiVerification(form, excludeClaimId) {
  const findings = [];
  let score = 100;
  const errors = validateForm(form, { strictDocuments: true });
  if (errors.length) {
    score -= Math.min(45, errors.length * 8);
    findings.push(finding("danger", "Mandatory field or document package is incomplete."));
  } else {
    findings.push(finding("success", "Mandatory field and document package is complete."));
  }

  Object.values(form.documents).forEach(doc => {
    const lower = doc.name.toLowerCase();
    if (!isAcceptedFile(doc.name, doc.type)) {
      score -= 25;
      findings.push(finding("danger", `${doc.name} has an unsupported file format.`));
    }
    if (doc.size < 35000 || lower.includes("blur") || lower.includes("unclear")) {
      score -= 12;
      findings.push(finding("warning", `${doc.name} may be unclear or too compressed for reliable OCR.`));
    }
    if (lower.includes("unsigned") || lower.includes("no-signature")) {
      score -= 16;
      findings.push(finding("warning", `${doc.name} may be missing a required signature.`));
    }
    if (lower.includes("mismatch")) {
      score -= 24;
      findings.push(finding("danger", `${doc.name} appears to contain mismatched customer or vehicle data.`));
    }
  });

  const duplicate = state.claims.find(claim => {
    if (claim.id === excludeClaimId || claim.status === STATUS.rejected) return false;
    const formIc = normalize(form.data.customerIcNumber);
    const formTradeIn = normalize(form.data.tradeInVehicleRegistrationNumber);
    const formNewCar = normalize(form.data.newCarRegistrationNumber);
    const sameIc = formIc && normalize(claim.data.customerIcNumber) === formIc;
    const sameTradeIn = formTradeIn && normalize(claim.data.tradeInVehicleRegistrationNumber) === formTradeIn;
    const sameNewCar = formNewCar && normalize(claim.data.newCarRegistrationNumber) === formNewCar;
    return sameIc && (sameTradeIn || sameNewCar);
  });

  if (duplicate) {
    score -= 30;
    findings.push(finding("danger", `Potential duplicate submission detected against ${duplicate.id}.`));
  } else {
    findings.push(finding("success", "No duplicate active submission detected."));
  }

  const expectedEvidence = getRequiredDocuments(form.data)
    .filter(doc => doc.conditional)
    .map(doc => doc.label);

  if (expectedEvidence.length) {
    findings.push(finding("success", `Extended family evidence required: ${expectedEvidence.join(", ")}.`));
  }

  const hasDanger = findings.some(item => item.level === "danger");
  const hasWarning = findings.some(item => item.level === "warning");
  score = Math.max(35, Math.min(100, score));

  return {
    score,
    result: hasDanger ? "Needs Manual Review" : hasWarning ? "Passed with Warnings" : "Passed",
    completedAt: null,
    findings
  };
}

function getRequiredDocuments(data) {
  const required = BASE_DOCUMENTS.filter(doc => doc.required);
  if (data.familyRegistration === "Yes") {
    if (data.familyRelationship === "Spouse") {
      required.push(BASE_DOCUMENTS.find(doc => doc.id === "marriageCertificate"));
    }
    if (data.familyRelationship === "Parent" || data.familyRelationship === "Child") {
      required.push(BASE_DOCUMENTS.find(doc => doc.id === "birthCertificate"));
    }
  }
  return required.filter(Boolean);
}

function claimsForUser(user) {
  if (!user) return [];
  if (user.role === "dealer") return state.claims.filter(claim => claim.dealerId === user.id).sort(byUpdatedDesc);
  return state.claims.slice().sort(byUpdatedDesc);
}

function reviewClaims() {
  return state.claims.filter(claim => claim.status === STATUS.pendingReview).sort(byUpdatedDesc);
}

function financeClaims() {
  return state.claims.filter(claim => claim.status === STATUS.approved || claim.status === STATUS.financeProcessing).sort(byUpdatedDesc);
}

function filterClaims(claims) {
  const query = normalize(ui.search);
  return claims.filter(claim => {
    const statusMatch = ui.statusFilter === "All" || claim.status === ui.statusFilter;
    const haystack = normalize([
      claim.id,
      claim.data.dealerCode,
      claim.data.dealershipName,
      claim.data.customerName,
      claim.data.customerIcNumber,
      claim.data.newCarRegistrationNumber,
      claim.data.tradeInVehicleRegistrationNumber
    ].join(" "));
    return statusMatch && (!query || haystack.includes(query));
  });
}

function calculateMetrics(claims) {
  const total = claims.length;
  const pendingReview = claims.filter(claim => claim.status === STATUS.pendingReview).length;
  const paid = claims.filter(claim => claim.status === STATUS.paid).length;
  const active = claims.filter(claim => ![STATUS.rejected, STATUS.paid, STATUS.draft].includes(claim.status)).length;
  const payoutTotal = claims.reduce((sum, claim) => sum + Number(claim.payoutAmount || 0), 0);
  const aiClaims = claims.filter(claim => claim.ai);
  const complianceRate = aiClaims.length
    ? Math.round(aiClaims.filter(claim => claim.ai.result !== "Needs Manual Review").length / aiClaims.length * 100)
    : 0;
  const ages = claims
    .filter(claim => ![STATUS.paid, STATUS.rejected, STATUS.draft].includes(claim.status))
    .map(claim => ageDays(claim.submittedAt || claim.createdAt));
  const averageAgeDays = ages.length ? Math.round(ages.reduce((sum, age) => sum + age, 0) / ages.length) : 0;
  const withinTarget = ages.length ? Math.round(ages.filter(age => age <= 14).length / ages.length * 100) : 100;
  return { total, pendingReview, paid, active, payoutTotal, complianceRate, averageAgeDays, withinTarget };
}

function statusBreakdown(claims) {
  return Object.values(STATUS).map(status => ({
    label: status,
    value: claims.filter(claim => claim.status === status).length
  })).filter(row => row.value > 0);
}

function groupErrors(errors) {
  return errors.reduce((grouped, error) => {
    grouped[error.field] = grouped[error.field] || [];
    grouped[error.field].push(error);
    return grouped;
  }, {});
}

function upsertClaim(claim) {
  const index = state.claims.findIndex(item => item.id === claim.id);
  if (index >= 0) {
    state.claims[index] = claim;
  } else {
    state.claims.unshift(claim);
  }
}

function nextClaimId() {
  const id = `UCM-2026-${String(state.nextClaimNumber).padStart(4, "0")}`;
  state.nextClaimNumber += 1;
  return id;
}

function findClaim(claimId) {
  return state.claims.find(claim => claim.id === claimId);
}

function addAudit(message, actor, claimId) {
  state.audit.push(auditEntry(message, actor, new Date().toISOString(), claimId));
}

function notify(userId, title, message, claimId) {
  state.notifications.push(notification(userId, title, message, claimId, new Date().toISOString(), false));
}

function notifyRole(roles, title, message, claimId) {
  state.users
    .filter(user => roles.includes(user.role))
    .forEach(user => notify(user.id, title, message, claimId));
}

function notificationsForUser(user) {
  if (!user) return [];
  return state.notifications.filter(item => item.userId === user.id);
}

function showToast(title, message) {
  ui.toast = { title, message };
}

function isAcceptedFile(name, type) {
  const extensionOk = /\.(pdf|jpe?g|png)$/i.test(name || "");
  const typeOk = ["application/pdf", "image/jpeg", "image/png", ""].includes(type || "");
  return extensionOk && typeOk;
}

function normalize(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function formatBytes(bytes) {
  const value = Number(bytes || 0);
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function formatDate(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-MY", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
}

function formatDateTime(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-MY", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function money(value) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR", maximumFractionDigits: 0 }).format(Number(value || 0));
}

function ageDays(value) {
  if (!value) return 0;
  return Math.max(0, Math.ceil((Date.now() - new Date(value).getTime()) / 86400000));
}

function byUpdatedDesc(a, b) {
  return new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function cryptoId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
