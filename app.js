import {
  CATEGORIES,
  WEB_ROUTES,
  adminReviewCampaign,
  adminReviewSubmission,
  adminReviewWithdrawal,
  adminToggleUserStatus,
  applyReferralCode,
  calculateRevenueSplit,
  createCampaign,
  createInitialEarnProState,
  formatInr,
  isSafeExternalUrl,
  requestSimulatedWithdrawal,
  resolveRoute,
  submitParticipationProof,
  toggleCampaignPause,
} from "./engine.js";

const STORAGE_KEY = "earnpro_web_demo_v2_inr";

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return createInitialEarnProState();
}

let state = loadState();
let selectedRoleForAuth = "USER";
let generatedOtp = null;
let selectedCategory = null;
let activeAdminTab = "campaigns";
let activeCampaignForModal = null;

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => { el.hidden = true; }, 3200);
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function currentUser() {
  return state.users.find((u) => u.userId === state.session.userId) || state.users[0];
}

function renderSplitHtml(budget, commission, pool, rewardPerTask) {
  const tasksNote = rewardPerTask > 0
    ? `Est. up to ${Math.floor(pool / rewardPerTask)} verified tasks at ${formatInr(rewardPerTask)}/task • Deducts & allocates ONLY after verification.`
    : `Deducts & allocates ONLY after legitimate participation is verified.`;
  return `
    <div class="row-between">
      <span class="strong small">40 / 60 Transparent Revenue Share (Demo ₹)</span>
      <span class="pill pill-blue">DEMO ONLY</span>
    </div>
    <div class="split-grid">
      <div class="split-cell"><div class="label">Budget</div><div class="amt">${formatInr(budget)}</div></div>
      <div class="split-cell"><div class="label">40% EarnPro</div><div class="amt blue">${formatInr(commission)}</div></div>
      <div class="split-cell"><div class="label">60% Participant</div><div class="amt emerald">${formatInr(pool)}</div></div>
    </div>
    <div class="muted small">${escapeHtml(tasksNote)}</div>
  `;
}

function switchTab(tab, updateHash = true) {
  const safeTab = resolveRoute(`#/${tab}`, state.session.signedIn);
  if (safeTab === "auth") {
    if (updateHash && window.location.hash !== WEB_ROUTES.auth) {
      window.location.hash = WEB_ROUTES.auth;
    }
    render();
    return;
  }
  document.querySelectorAll(".tab-panel").forEach((p) => { p.hidden = true; });
  const target = document.getElementById(`tab-${safeTab}`);
  if (target) target.hidden = false;
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === safeTab);
  });
  const targetHash = WEB_ROUTES[safeTab] || WEB_ROUTES.home;
  if (updateHash && window.location.hash !== targetHash) {
    window.location.hash = targetHash;
  }
  render();
}

function syncFromCurrentHash() {
  const routeTab = resolveRoute(window.location.hash, state.session.signedIn);
  if (routeTab === "auth") {
    render();
  } else {
    switchTab(routeTab, false);
  }
}

function render() {
  const signedIn = Boolean(state.session.signedIn);
  document.getElementById("auth-view").hidden = signedIn;
  document.getElementById("workspace-view").hidden = !signedIn;
  document.getElementById("topbar").hidden = !signedIn;
  if (!signedIn) return;

  const user = currentUser();
  document.getElementById("topbar-balance-text").textContent = `${formatInr(user.balanceInr)} DEMO`;
  document.getElementById("topbar-admin-btn").hidden = !state.session.sandboxAdmin;
  document.getElementById("sidebar-admin-btn").hidden = !state.session.sandboxAdmin;

  // Home category filters & approved campaigns
  const catContainer = document.getElementById("category-filters");
  catContainer.innerHTML = [`<button type="button" class="chip ${selectedCategory === null ? "active" : ""}" data-cat="">All</button>`]
    .concat(CATEGORIES.map((c) => `<button type="button" class="chip ${selectedCategory === c ? "active" : ""}" data-cat="${c}">${c}</button>`))
    .join("");
  catContainer.querySelectorAll("[data-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedCategory = btn.dataset.cat || null;
      render();
    });
  });

  const approved = state.campaigns.filter((c) => c.status === "APPROVED" && (!selectedCategory || c.category === selectedCategory));
  document.getElementById("home-campaign-list").innerHTML = approved.length === 0
    ? `<div class="card"><div class="strong">No Approved Campaigns Here</div><p class="muted">Try another category or create a campaign in Promote.</p></div>`
    : approved.map((c) => `
      <article class="card">
        <div class="row-between">
          <span class="pill pill-blue">SPONSORED • ${escapeHtml(c.category)}</span>
          <span class="pill pill-emerald">+${formatInr(c.rewardPerTaskInr)} • 60%</span>
        </div>
        <h3>${escapeHtml(c.title)}</h3>
        <p class="muted">${escapeHtml(c.description)}</p>
        <div class="split-grid">
          <div class="split-cell"><div class="label">Budget</div><div class="amt">${formatInr(c.budgetInr)}</div></div>
          <div class="split-cell"><div class="label">40% Fee</div><div class="amt blue">${formatInr(c.commissionInr)}</div></div>
          <div class="split-cell"><div class="label">60% Pool</div><div class="amt emerald">${formatInr(c.participantPoolInr)}</div></div>
        </div>
        <div class="row-between muted small">
          <span>Verified Pool: ${formatInr(c.spentParticipantInr)} / ${formatInr(c.participantPoolInr)}</span>
          <span class="emerald">${c.completionsCount} verified</span>
        </div>
        <button type="button" class="btn btn-primary btn-block" data-open-camp="${escapeHtml(c.id)}">Open &amp; Submit Proof (${formatInr(c.rewardPerTaskInr)})</button>
      </article>
    `).join("");

  document.querySelectorAll("[data-open-camp]").forEach((btn) => {
    btn.addEventListener("click", () => openProofModal(btn.dataset.openCamp));
  });

  // Tasks tab
  document.getElementById("tasks-user-name").textContent = user.displayName;
  document.getElementById("tasks-user-phone").textContent = `${user.phoneMasked} • ${user.role}`;
  document.getElementById("tasks-balance").textContent = formatInr(user.balanceInr);
  document.getElementById("tasks-pending").textContent = formatInr(user.pendingInr);
  document.getElementById("toggle-admin-sandbox").checked = state.session.sandboxAdmin;
  document.getElementById("open-admin-panel-btn").hidden = !state.session.sandboxAdmin;

  const mySubs = state.submissions.filter((s) => s.userId === user.userId);
  document.getElementById("tasks-submissions-list").innerHTML = mySubs.map((s) => {
    const tone = s.status === "APPROVED" ? "pill-emerald" : s.status === "REJECTED" ? "pill-rose" : "pill-amber";
    return `
      <div class="card">
        <div class="row-between">
          <div class="strong">${escapeHtml(s.campaignTitle)}</div>
          <span class="pill ${tone}">${escapeHtml(s.status)}</span>
        </div>
        <div class="small emerald">Handle: ${escapeHtml(s.proofHandle)} • 60% Reward: +${formatInr(s.rewardInr)} (40% Fee: ${formatInr(s.commissionShareInr)})</div>
        <p class="muted small">${escapeHtml(s.proofNote)}</p>
      </div>
    `;
  }).join("") || `<div class="card muted">No proof submissions yet.</div>`;

  // Advertiser tab
  const myCamps = state.campaigns.filter((c) => c.advertiserId === user.userId);
  const sumPart = myCamps.reduce((a, c) => a + c.spentParticipantInr, 0);
  const sumComm = myCamps.reduce((a, c) => a + c.allocatedCommissionInr, 0);
  document.getElementById("adv-stat-participant").textContent = formatInr(sumPart);
  document.getElementById("adv-stat-commission").textContent = formatInr(sumComm);
  updateLivePricingPreview();

  document.getElementById("adv-campaign-list").innerHTML = myCamps.map((c) => {
    const tone = c.status === "APPROVED" ? "pill-emerald" : c.status === "REJECTED" ? "pill-rose" : "pill-amber";
    return `
      <div class="card">
        <div class="row-between">
          <div class="strong">${escapeHtml(c.title)}</div>
          <span class="pill ${tone}">${escapeHtml(c.status)}</span>
        </div>
        <div class="small">Budget ${formatInr(c.budgetInr)} • Reward ${formatInr(c.rewardPerTaskInr)}/task</div>
        <div class="small blue">40% Platform Commission: ${formatInr(c.allocatedCommissionInr)} / ${formatInr(c.commissionInr)}</div>
        <div class="small emerald">60% Participant Rewards: ${formatInr(c.spentParticipantInr)} / ${formatInr(c.participantPoolInr)}</div>
        ${c.status === "APPROVED" || c.status === "PAUSED" ? `<button type="button" class="btn btn-outline btn-sm" data-pause-camp="${escapeHtml(c.id)}">${c.status === "APPROVED" ? "Pause Campaign" : "Resume Campaign"}</button>` : ""}
      </div>
    `;
  }).join("");
  document.querySelectorAll("[data-pause-camp]").forEach((btn) => {
    btn.addEventListener("click", () => {
      try {
        toggleCampaignPause(state, btn.dataset.pauseCamp);
        saveState();
        render();
        showToast("Campaign status updated.");
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  // Wallet tab
  document.getElementById("wallet-balance").textContent = `${formatInr(user.balanceInr)} (DEMO)`;
  document.getElementById("wallet-pending").textContent = formatInr(user.pendingInr);
  document.getElementById("wallet-lifetime").textContent = formatInr(user.lifetimeInr);

  const myWds = state.withdrawals.filter((w) => w.userId === user.userId);
  document.getElementById("wallet-wd-list").innerHTML = myWds.map((w) => `
    <div class="card row-between">
      <div>
        <div class="strong">${escapeHtml(w.rewardType)}</div>
        <div class="small emerald">${formatInr(w.amountInr)} (DEMO ONLY)</div>
      </div>
      <span class="pill ${w.status === "APPROVED" ? "pill-emerald" : w.status === "REJECTED" ? "pill-rose" : "pill-amber"}">${escapeHtml(w.status)}</span>
    </div>
  `).join("") || `<div class="card muted">No simulated withdrawal requests yet.</div>`;

  const myTx = state.transactions.filter((t) => t.userId === user.userId);
  const partTx = myTx.filter((t) => t.type !== "PLATFORM_COMMISSION");
  const commTx = myTx.filter((t) => t.type === "PLATFORM_COMMISSION");
  document.getElementById("wallet-tx-list").innerHTML = partTx.map((t) => `
    <div class="card row-between">
      <div>
        <div class="strong">${escapeHtml(t.title)}</div>
        <div class="muted small">${escapeHtml(t.type)} • DEMO ONLY</div>
      </div>
      <div class="strong ${t.amountInr >= 0 ? "emerald" : ""}">${t.amountInr >= 0 ? "+" : ""}${formatInr(t.amountInr)}</div>
    </div>
  `).join("");
  document.getElementById("wallet-comm-list").innerHTML = commTx.map((t) => `
    <div class="card row-between">
      <div>
        <div class="strong">${escapeHtml(t.title)}</div>
        <div class="muted small">${escapeHtml(t.type)} • DEMO AUDIT</div>
      </div>
      <div class="strong blue">${formatInr(t.commissionInr)}</div>
    </div>
  `).join("");

  // Referrals tab
  document.getElementById("ref-my-code").textContent = user.referralCode;
  document.getElementById("ref-apply-form").hidden = Boolean(user.referredBy);
  document.getElementById("ref-list").innerHTML = state.referrals.map((r) => `
    <div class="card row-between">
      <div>
        <div class="strong">${escapeHtml(r.referredUserName)}</div>
        <div class="small emerald">Code: ${escapeHtml(r.referralCode)} • +${formatInr(r.bonusInr)} (Demo)</div>
      </div>
      <span class="pill pill-emerald">${escapeHtml(r.status)}</span>
    </div>
  `).join("");

  // Admin tab
  const approvedTotal = state.campaigns.filter((c) => c.status === "APPROVED" || c.status === "PAUSED").reduce((a, c) => a + c.budgetInr, 0);
  const allocComm = state.campaigns.reduce((a, c) => a + c.allocatedCommissionInr, 0);
  const allocPart = state.campaigns.reduce((a, c) => a + c.spentParticipantInr, 0);
  document.getElementById("admin-finance-summary").innerHTML = renderSplitHtml(approvedTotal, allocComm, allocPart, 0);
  renderAdminPanelContent();
}

function renderAdminPanelContent() {
  const el = document.getElementById("admin-panel-content");
  if (!state.session.sandboxAdmin) {
    el.innerHTML = `<div class="card">Admin access is protected by RBAC. Enable Demo Admin Sandbox on the Tasks tab to preview moderation.</div>`;
    return;
  }
  if (activeAdminTab === "campaigns") {
    el.innerHTML = state.campaigns.map((c) => `
      <div class="card">
        <div class="row-between">
          <div class="strong">${escapeHtml(c.title)}</div>
          <span class="pill pill-amber">${escapeHtml(c.status)}</span>
        </div>
        <div class="small blue">Budget ${formatInr(c.budgetInr)} • 40% Fee ${formatInr(c.commissionInr)} • 60% Pool ${formatInr(c.participantPoolInr)}</div>
        <div class="hero-actions">
          <button type="button" class="btn btn-emerald btn-sm" data-adm-camp="${escapeHtml(c.id)}" data-st="APPROVED">Approve</button>
          <button type="button" class="btn btn-outline btn-sm" data-adm-camp="${escapeHtml(c.id)}" data-st="PAUSED">Pause</button>
          <button type="button" class="btn btn-danger btn-sm" data-adm-camp="${escapeHtml(c.id)}" data-st="REJECTED">Reject</button>
        </div>
      </div>
    `).join("");
    el.querySelectorAll("[data-adm-camp]").forEach((b) => {
      b.addEventListener("click", () => {
        try {
          adminReviewCampaign(state, b.dataset.admCamp, b.dataset.st, b.dataset.st === "REJECTED" ? "Did not meet guidelines" : "");
          saveState();
          render();
          showToast(`Campaign marked ${b.dataset.st}.`);
        } catch (err) { showToast(err.message); }
      });
    });
  } else if (activeAdminTab === "proofs") {
    el.innerHTML = state.submissions.map((s) => `
      <div class="card">
        <div class="row-between">
          <div class="strong">${escapeHtml(s.campaignTitle)}</div>
          <span class="pill pill-amber">${escapeHtml(s.status)}</span>
        </div>
        <div class="small emerald">${escapeHtml(s.userDisplayName)} (${escapeHtml(s.proofHandle)}) • 60% Reward: +${formatInr(s.rewardInr)} • 40% Fee: ${formatInr(s.commissionShareInr)}</div>
        <p class="muted small">${escapeHtml(s.proofNote)}</p>
        ${s.status === "PENDING" ? `
          <div class="hero-actions">
            <button type="button" class="btn btn-emerald btn-sm" data-adm-sub="${escapeHtml(s.id)}" data-ok="1">Verify &amp; Allocate ${formatInr(s.rewardInr)}</button>
            <button type="button" class="btn btn-danger btn-sm" data-adm-sub="${escapeHtml(s.id)}" data-ok="0">Reject</button>
          </div>` : ""}
      </div>
    `).join("");
    el.querySelectorAll("[data-adm-sub]").forEach((b) => {
      b.addEventListener("click", () => {
        try {
          adminReviewSubmission(state, b.dataset.admSub, b.dataset.ok === "1");
          saveState();
          render();
          showToast(b.dataset.ok === "1" ? "Verified & 60/40 ₹ allocated!" : "Proof rejected.");
        } catch (err) { showToast(err.message); }
      });
    });
  } else if (activeAdminTab === "users") {
    el.innerHTML = state.users.map((u) => `
      <div class="card row-between">
        <div>
          <div class="strong">${escapeHtml(u.displayName)}</div>
          <div class="small emerald">${escapeHtml(u.role)} • ${formatInr(u.balanceInr)} (DEMO) • ${escapeHtml(u.status)}</div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-adm-user="${escapeHtml(u.userId)}">${u.status === "ACTIVE" ? "Suspend" : "Activate"}</button>
      </div>
    `).join("");
    el.querySelectorAll("[data-adm-user]").forEach((b) => {
      b.addEventListener("click", () => {
        try {
          const updated = adminToggleUserStatus(state, b.dataset.admUser);
          saveState();
          render();
          showToast(`User marked ${updated.status}.`);
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  } else {
    el.innerHTML = state.withdrawals.map((w) => `
      <div class="card">
        <div class="row-between">
          <div class="strong">${escapeHtml(w.userDisplayName)} • ${formatInr(w.amountInr)} (DEMO)</div>
          <span class="pill pill-amber">${escapeHtml(w.status)}</span>
        </div>
        ${w.status === "PENDING" ? `
          <div class="hero-actions">
            <button type="button" class="btn btn-emerald btn-sm" data-adm-wd="${escapeHtml(w.id)}" data-ok="1">Simulate Approve</button>
            <button type="button" class="btn btn-danger btn-sm" data-adm-wd="${escapeHtml(w.id)}" data-ok="0">Reject &amp; Refund</button>
          </div>` : ""}
      </div>
    `).join("");
    el.querySelectorAll("[data-adm-wd]").forEach((b) => {
      b.addEventListener("click", () => {
        try {
          adminReviewWithdrawal(state, b.dataset.admWd, b.dataset.ok === "1");
          saveState();
          render();
          showToast(b.dataset.ok === "1" ? "Demo withdrawal approved." : "Rejected & demo balance restored.");
        } catch (err) { showToast(err.message); }
      });
    });
  }
}

function updateLivePricingPreview() {
  const b = Number(document.getElementById("adv-budget").value) || 0;
  const r = Number(document.getElementById("adv-reward").value) || 0;
  const split = calculateRevenueSplit(b);
  document.getElementById("adv-live-split").innerHTML = renderSplitHtml(
    split.totalBudgetInr,
    split.platformCommissionInr,
    split.participantPoolInr,
    r
  );
}

function openProofModal(campaignId) {
  const camp = state.campaigns.find((c) => c.id === campaignId);
  if (!camp) return;
  activeCampaignForModal = camp;
  document.getElementById("modal-cat").textContent = `SPONSORED • ${camp.category}`;
  document.getElementById("modal-title").textContent = camp.title;
  document.getElementById("modal-desc").textContent = camp.description;
  document.getElementById("modal-split").innerHTML = renderSplitHtml(camp.budgetInr, camp.commissionInr, camp.participantPoolInr, camp.rewardPerTaskInr);
  const link = document.getElementById("modal-open-link");
  link.href = isSafeExternalUrl(camp.targetUrl) ? camp.targetUrl : "#";
  document.getElementById("proof-modal").hidden = false;
}

// Event Wiring
document.querySelectorAll("#auth-role-chips .chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    selectedRoleForAuth = chip.dataset.role;
    document.querySelectorAll("#auth-role-chips .chip").forEach((c) => c.classList.toggle("active", c === chip));
  });
});

document.getElementById("btn-gen-otp").addEventListener("click", () => {
  const name = document.getElementById("auth-name").value.trim();
  const digits = document.getElementById("auth-phone").value.replace(/\D/g, "");
  const errEl = document.getElementById("auth-error");
  errEl.hidden = true;
  if (name.length < 2) { errEl.textContent = "Enter a valid display name."; errEl.hidden = false; return; }
  if (digits.length < 8) { errEl.textContent = "Enter at least 8 digits for demo mobile number."; errEl.hidden = false; return; }
  generatedOtp = String(100000 + Math.floor(Math.random() * 900000));
  document.getElementById("otp-display").textContent = `Demo Code: ${generatedOtp}`;
  document.getElementById("auth-otp-input").value = generatedOtp;
  document.getElementById("otp-box").hidden = false;
});

document.getElementById("btn-verify-otp").addEventListener("click", () => {
  const entered = document.getElementById("auth-otp-input").value.trim();
  const errEl = document.getElementById("auth-error");
  if (!generatedOtp || entered !== generatedOtp) {
    errEl.textContent = "Demo OTP does not match the generated test code.";
    errEl.hidden = false;
    return;
  }
  const user = currentUser();
  user.displayName = document.getElementById("auth-name").value.trim();
  const digits = document.getElementById("auth-phone").value.replace(/\D/g, "");
  user.phoneMasked = `+•• ••••• ${digits.slice(-4)}`;
  user.role = selectedRoleForAuth;
  state.session.signedIn = true;
  saveState();
  switchTab("home");
});

document.getElementById("topbar-signout-btn").addEventListener("click", () => {
  state.session.signedIn = false;
  saveState();
  window.location.hash = WEB_ROUTES.auth;
  render();
});

document.getElementById("btn-reset-demo").addEventListener("click", () => {
  const prevSignedIn = state.session.signedIn;
  state = createInitialEarnProState();
  state.session.signedIn = prevSignedIn;
  saveState();
  switchTab("home");
  showToast("Local demo data reset to defaults.");
});

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});
document.getElementById("topbar-wallet-btn").addEventListener("click", () => switchTab("wallet"));
document.getElementById("topbar-admin-btn").addEventListener("click", () => switchTab("admin"));
document.getElementById("hero-launch-btn").addEventListener("click", () => switchTab("advertiser"));
document.getElementById("hero-wallet-btn").addEventListener("click", () => switchTab("wallet"));
document.getElementById("open-admin-panel-btn").addEventListener("click", () => switchTab("admin"));

document.getElementById("toggle-admin-sandbox").addEventListener("change", (e) => {
  state.session.sandboxAdmin = Boolean(e.target.checked);
  saveState();
  render();
  showToast(state.session.sandboxAdmin ? "Demo Admin Sandbox enabled." : "Demo Admin Sandbox disabled.");
});

document.getElementById("btn-toggle-adv-form").addEventListener("click", () => {
  const form = document.getElementById("adv-create-form");
  form.hidden = !form.hidden;
});
document.getElementById("adv-budget").addEventListener("input", updateLivePricingPreview);
document.getElementById("adv-reward").addEventListener("input", updateLivePricingPreview);

document.getElementById("adv-create-form").addEventListener("submit", (e) => {
  e.preventDefault();
  try {
    createCampaign(state, {
      title: document.getElementById("adv-title").value,
      category: document.getElementById("adv-category").value,
      targetUrl: document.getElementById("adv-url").value,
      description: document.getElementById("adv-desc").value,
      budgetInr: document.getElementById("adv-budget").value,
      rewardPerTaskInr: document.getElementById("adv-reward").value,
      sponsoredDisclosure: document.getElementById("adv-disclosure").checked,
      termsAccepted: document.getElementById("adv-terms").checked,
    });
    e.target.reset();
    document.getElementById("adv-url").value = "https://";
    document.getElementById("adv-budget").value = "100";
    document.getElementById("adv-reward").value = "15";
    e.target.hidden = true;
    saveState();
    render();
    showToast("Campaign submitted for Admin review!");
  } catch (err) { showToast(err.message); }
});

document.getElementById("wallet-wd-form").addEventListener("submit", (e) => {
  e.preventDefault();
  try {
    requestSimulatedWithdrawal(
      state,
      document.getElementById("wd-type").value,
      document.getElementById("wd-amount").value,
      document.getElementById("wd-note").value
    );
    document.getElementById("wd-note").value = "";
    saveState();
    render();
    showToast("Simulated Demo ₹ withdrawal request submitted.");
  } catch (err) { showToast(err.message); }
});

document.getElementById("btn-copy-ref").addEventListener("click", async () => {
  const code = currentUser().referralCode;
  try { await navigator.clipboard.writeText(code); } catch {}
  showToast(`Copied referral code ${code}`);
});

document.getElementById("ref-apply-form").addEventListener("submit", (e) => {
  e.preventDefault();
  try {
    applyReferralCode(state, document.getElementById("ref-input").value);
    saveState();
    render();
    showToast("Referral applied (+₹25 Demo Bonus)!");
  } catch (err) { showToast(err.message); }
});

function closeProofModal() {
  document.getElementById("proof-modal").hidden = true;
  activeCampaignForModal = null;
}

document.getElementById("modal-close-btn").addEventListener("click", closeProofModal);
document.getElementById("proof-modal").addEventListener("click", (e) => {
  if (e.target.id === "proof-modal") closeProofModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !document.getElementById("proof-modal").hidden) {
    closeProofModal();
  }
});

document.getElementById("modal-proof-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!activeCampaignForModal) return;
  try {
    submitParticipationProof(
      state,
      activeCampaignForModal.id,
      document.getElementById("modal-handle").value,
      document.getElementById("modal-note").value
    );
    e.target.reset();
    closeProofModal();
    saveState();
    render();
    showToast("Proof submitted! Rewards allocate after verification.");
  } catch (err) { showToast(err.message); }
});

document.querySelectorAll("#admin-subtabs .chip").forEach((b) => {
  b.addEventListener("click", () => {
    activeAdminTab = b.dataset.admintab;
    document.querySelectorAll("#admin-subtabs .chip").forEach((c) => c.classList.toggle("active", c === b));
    renderAdminPanelContent();
  });
});

window.addEventListener("hashchange", syncFromCurrentHash);
syncFromCurrentHash();
