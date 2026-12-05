export const CATEGORIES = ["APPS", "GAMES", "WEBSITES", "YOUTUBE", "FACEBOOK", "INSTAGRAM"];

export const WEB_ROUTES = Object.freeze({
  auth: "#/auth",
  home: "#/home",
  tasks: "#/tasks",
  advertiser: "#/promote",
  wallet: "#/wallet",
  referrals: "#/referrals",
  admin: "#/admin",
});

const TAB_ALIASES = {
  "": "home",
  home: "home",
  tasks: "tasks",
  dashboard: "tasks",
  promote: "advertiser",
  advertiser: "advertiser",
  campaigns: "advertiser",
  wallet: "wallet",
  referrals: "referrals",
  admin: "admin",
  auth: "auth",
  login: "auth",
};

export function resolveRoute(hashOrPath, signedIn) {
  const cleaned = String(hashOrPath || "")
    .replace(/^#/, "")
    .replace(/^\/+|\/+$/g, "")
    .toLowerCase();
  const segment = cleaned.split(/[/?]/)[0] || "";
  const resolved = TAB_ALIASES[segment] || "home";
  if (!signedIn) {
    return "auth";
  }
  return resolved === "auth" ? "home" : resolved;
}

export function calculateRevenueSplit(budgetInr) {
  const safe = Math.max(0, Number(budgetInr) || 0);
  const totalPaise = Math.round(safe * 100);
  const commissionPaise = Math.floor((totalPaise * 40) / 100);
  const participantPaise = totalPaise - commissionPaise;
  return {
    totalBudgetInr: totalPaise / 100,
    platformCommissionInr: commissionPaise / 100,
    participantPoolInr: participantPaise / 100,
  };
}

export function calculateVerifiedTaskCommission(rewardInr) {
  const rewardPaise = Math.round(Math.max(0, Number(rewardInr) || 0) * 100);
  const commissionPaise = Math.floor((rewardPaise * 2 + 1) / 3);
  return commissionPaise / 100;
}

export function formatInr(amount) {
  const paise = Math.round((Number(amount) || 0) * 100);
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(paise);
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  return frac === 0 ? `${sign}₹${whole}` : `${sign}₹${whole}.${String(frac).padStart(2, "0")}`;
}

export function isSafeExternalUrl(raw) {
  try {
    const trimmed = String(raw || "").trim();
    if (trimmed.length < 10 || trimmed.length > 300) return false;
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    const h = url.hostname.toLowerCase();
    if (["localhost", "127.0.0.1", "0.0.0.0", "169.254.169.254", "::1"].includes(h)) return false;
    if (h.startsWith("10.") || h.startsWith("192.168.") || h.startsWith("172.16.")) return false;
    return true;
  } catch {
    return false;
  }
}

export function createInitialEarnProState() {
  return {
    session: {
      signedIn: false,
      userId: "demo_user_1",
      sandboxAdmin: false,
    },
    users: [
      {
        userId: "demo_user_1",
        displayName: "Alex Rivera",
        phoneMasked: "+•• ••••• 3210",
        role: "USER",
        status: "ACTIVE",
        balanceInr: 119,
        pendingInr: 15,
        lifetimeInr: 219,
        referralCode: "EARN-PRO88",
        referredBy: "",
        referralCount: 2,
      },
      {
        userId: "demo_adv_1",
        displayName: "GreenPulse Studio",
        phoneMasked: "+•• ••••• 9012",
        role: "ADVERTISER",
        status: "ACTIVE",
        balanceInr: 450,
        pendingInr: 0,
        lifetimeInr: 900,
        referralCode: "EARN-GPS01",
        referredBy: "",
        referralCount: 4,
      },
    ],
    campaigns: [
      {
        id: "camp_app_focus",
        advertiserId: "demo_user_1",
        advertiserName: "FocusPulse Labs",
        title: "FocusPulse Deep Work App (₹100 Demo Budget)",
        category: "APPS",
        targetUrl: "https://play.google.com/store",
        description: "Explore FocusPulse productivity app features and submit genuine UX feedback. ₹100 budget = ₹40 platform commission + ₹60 participant allocation.",
        status: "APPROVED",
        budgetInr: 100,
        commissionInr: 40,
        participantPoolInr: 60,
        rewardPerTaskInr: 15,
        spentParticipantInr: 15,
        allocatedCommissionInr: 10,
        completionsCount: 1,
        termsAccepted: true,
        rejectionReason: "",
      },
      {
        id: "camp_game_nebula",
        advertiserId: "demo_adv_1",
        advertiserName: "Vortex Indie Games",
        title: "Neon Drift Tactical Arena Beta",
        category: "GAMES",
        targetUrl: "https://itch.io",
        description: "Visit the Neon Drift indie devlog and submit honest mechanics feedback.",
        status: "APPROVED",
        budgetInr: 500,
        commissionInr: 200,
        participantPoolInr: 300,
        rewardPerTaskInr: 60,
        spentParticipantInr: 120,
        allocatedCommissionInr: 80,
        completionsCount: 2,
        termsAccepted: true,
        rejectionReason: "",
      },
      {
        id: "camp_web_devtools",
        advertiserId: "demo_adv_1",
        advertiserName: "MetricCraft Cloud",
        title: "MetricCraft Web Analytics Sandbox",
        category: "WEBSITES",
        targetUrl: "https://example.org",
        description: "Browse the MetricCraft interactive web demo and share one genuine feature suggestion.",
        status: "APPROVED",
        budgetInr: 400,
        commissionInr: 160,
        participantPoolInr: 240,
        rewardPerTaskInr: 30,
        spentParticipantInr: 60,
        allocatedCommissionInr: 40,
        completionsCount: 2,
        termsAccepted: true,
        rejectionReason: "",
      },
      {
        id: "camp_yt_creator",
        advertiserId: "demo_adv_1",
        advertiserName: "CodeWithAria",
        title: "Build Clean Mobile UIs — Episode 14",
        category: "YOUTUBE",
        targetUrl: "https://www.youtube.com",
        description: "Watch the tutorial walkthrough and submit a brief summary of your key takeaway.",
        status: "APPROVED",
        budgetInr: 300,
        commissionInr: 120,
        participantPoolInr: 180,
        rewardPerTaskInr: 30,
        spentParticipantInr: 30,
        allocatedCommissionInr: 20,
        completionsCount: 1,
        termsAccepted: true,
        rejectionReason: "",
      },
      {
        id: "camp_fb_community",
        advertiserId: "demo_user_1",
        advertiserName: "Indie Builders",
        title: "Indie Builders Community Showcase",
        category: "FACEBOOK",
        targetUrl: "https://www.facebook.com",
        description: "Visit the public creator community thread and share your participation handle.",
        status: "APPROVED",
        budgetInr: 250,
        commissionInr: 100,
        participantPoolInr: 150,
        rewardPerTaskInr: 15,
        spentParticipantInr: 15,
        allocatedCommissionInr: 10,
        completionsCount: 1,
        termsAccepted: true,
        rejectionReason: "",
      },
      {
        id: "camp_ig_design",
        advertiserId: "demo_adv_1",
        advertiserName: "EmeraldVisuals",
        title: "Navy & Royal Blue UI Brand Carousel",
        category: "INSTAGRAM",
        targetUrl: "https://www.instagram.com",
        description: "View the sponsored UI design carousel and submit honest critique notes.",
        status: "APPROVED",
        budgetInr: 200,
        commissionInr: 80,
        participantPoolInr: 120,
        rewardPerTaskInr: 24,
        spentParticipantInr: 24,
        allocatedCommissionInr: 16,
        completionsCount: 1,
        termsAccepted: true,
        rejectionReason: "",
      },
      {
        id: "camp_pending_review",
        advertiserId: "demo_user_1",
        advertiserName: "EcoTrack",
        title: "EcoTrack Habit Companion Launch",
        category: "APPS",
        targetUrl: "https://example.com/ecotrack",
        description: "Explore the EcoTrack companion preview and share legitimate onboarding feedback.",
        status: "PENDING_REVIEW",
        budgetInr: 100,
        commissionInr: 40,
        participantPoolInr: 60,
        rewardPerTaskInr: 30,
        spentParticipantInr: 0,
        allocatedCommissionInr: 0,
        completionsCount: 0,
        termsAccepted: true,
        rejectionReason: "",
      },
    ],
    submissions: [
      {
        id: "sub_demo_1",
        userId: "demo_user_1",
        userDisplayName: "Alex Rivera",
        campaignId: "camp_app_focus",
        campaignTitle: "FocusPulse Deep Work App (₹100 Demo Budget)",
        rewardInr: 15,
        commissionShareInr: 10,
        proofHandle: "@alex_promoter",
        proofNote: "Visited FocusPulse page and tested the focus preset workflow.",
        status: "PENDING",
        reviewNote: "",
      },
    ],
    transactions: [
      { id: "tx_welcome", userId: "demo_user_1", type: "WELCOME_BONUS", title: "Welcome Demo Credit (Simulated)", amountInr: 50, commissionInr: 0, simulatedOnly: true },
      { id: "tx_earn_1", userId: "demo_user_1", type: "EARN_TASK", title: "Verified: Neon Drift Beta (60% Share)", amountInr: 60, commissionInr: 40, simulatedOnly: true },
      { id: "tx_comm_1", userId: "demo_user_1", type: "PLATFORM_COMMISSION", title: "EarnPro Commission (40% of ₹100 verified task)", amountInr: 40, commissionInr: 40, simulatedOnly: true },
      { id: "tx_earn_2", userId: "demo_user_1", type: "EARN_TASK", title: "Verified: MetricCraft Web Sandbox (60% Share)", amountInr: 30, commissionInr: 20, simulatedOnly: true },
      { id: "tx_comm_2", userId: "demo_user_1", type: "PLATFORM_COMMISSION", title: "EarnPro Commission (40% of ₹50 verified task)", amountInr: 20, commissionInr: 20, simulatedOnly: true },
      { id: "tx_earn_3", userId: "demo_user_1", type: "EARN_TASK", title: "Verified: CodeWithAria Ep 14 (60% Share)", amountInr: 30, commissionInr: 20, simulatedOnly: true },
      { id: "tx_comm_3", userId: "demo_user_1", type: "PLATFORM_COMMISSION", title: "EarnPro Commission (40% of ₹50 verified task)", amountInr: 20, commissionInr: 20, simulatedOnly: true },
      { id: "tx_earn_4", userId: "demo_user_1", type: "EARN_TASK", title: "Verified: Navy & Royal Blue Carousel (60% Share)", amountInr: 24, commissionInr: 16, simulatedOnly: true },
      { id: "tx_comm_4", userId: "demo_user_1", type: "PLATFORM_COMMISSION", title: "EarnPro Commission (40% of ₹40 verified task)", amountInr: 16, commissionInr: 16, simulatedOnly: true },
      { id: "tx_ref_1", userId: "demo_user_1", type: "REFERRAL_BONUS", title: "Demo Referral Bonus: Maya Lin", amountInr: 25, commissionInr: 0, simulatedOnly: true },
      { id: "tx_wd_1", userId: "demo_user_1", type: "SIMULATED_WITHDRAWAL", title: "Demo Withdrawal Request: Simulated Gift Voucher", amountInr: -100, commissionInr: 0, simulatedOnly: true },
    ],
    withdrawals: [
      { id: "wd_demo_1", userId: "demo_user_1", userDisplayName: "Alex Rivera", rewardType: "SIMULATED_VOUCHER", amountInr: 100, note: "Demo voucher simulation", status: "PENDING", simulatedOnly: true },
    ],
    referrals: [
      { id: "ref_demo_1", referrerId: "demo_user_1", referredUserName: "Maya Lin", referralCode: "EARN-PRO88", bonusInr: 25, status: "CREDITED" },
    ],
  };
}

export function createCampaign(state, input) {
  const user = state.users.find((u) => u.userId === state.session.userId);
  if (!user) throw new Error("Sign in required.");
  if (user.status === "SUSPENDED") throw new Error("Account is suspended.");
  const title = String(input.title || "").trim();
  const desc = String(input.description || "").trim();
  const budget = Number(input.budgetInr);
  const reward = Number(input.rewardPerTaskInr);
  if (title.length < 5 || title.length > 80) throw new Error("Campaign title must be 5-80 characters.");
  if (!isSafeExternalUrl(input.targetUrl)) throw new Error("Enter a valid public https:// URL.");
  if (desc.length < 15 || desc.length > 500) throw new Error("Description must be 15-500 characters.");
  if (!Number.isFinite(budget) || budget < 100 || budget > 100000) throw new Error("Budget must be ₹100 to ₹1,00,000.");
  const split = calculateRevenueSplit(budget);
  if (!Number.isFinite(reward) || reward < 5 || reward > split.participantPoolInr) {
    throw new Error(`Reward/task must be ₹5 to ${formatInr(split.participantPoolInr)}.`);
  }
  if (!input.sponsoredDisclosure) throw new Error("Confirm transparent sponsored listing policy.");
  if (!input.termsAccepted) throw new Error("Accept the 40/60 pricing & Demo-Only terms.");

  const camp = {
    id: `camp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    advertiserId: state.session.userId,
    advertiserName: user.displayName || "Advertiser",
    title,
    category: CATEGORIES.includes(input.category) ? input.category : "APPS",
    targetUrl: String(input.targetUrl).trim(),
    description: desc,
    status: "PENDING_REVIEW",
    budgetInr: split.totalBudgetInr,
    commissionInr: split.platformCommissionInr,
    participantPoolInr: split.participantPoolInr,
    rewardPerTaskInr: reward,
    spentParticipantInr: 0,
    allocatedCommissionInr: 0,
    completionsCount: 0,
    termsAccepted: true,
    rejectionReason: "",
  };
  state.campaigns.unshift(camp);
  return camp;
}

export function toggleCampaignPause(state, campaignId) {
  const user = state.users.find((u) => u.userId === state.session.userId);
  if (!user) throw new Error("Sign in required.");
  if (user.status === "SUSPENDED") throw new Error("Account is suspended.");
  const camp = state.campaigns.find((c) => c.id === campaignId);
  if (!camp) throw new Error("Campaign not found.");
  if (camp.advertiserId !== user.userId && !state.session.sandboxAdmin) {
    throw new Error("Only the campaign owner or admin can toggle status.");
  }
  if (camp.status !== "APPROVED" && camp.status !== "PAUSED") {
    throw new Error("Only approved or paused campaigns can be toggled.");
  }
  camp.status = camp.status === "APPROVED" ? "PAUSED" : "APPROVED";
  return camp;
}

export function adminReviewCampaign(state, campaignId, newStatus, reason = "") {
  if (!state.session.sandboxAdmin) throw new Error("Admin access required.");
  const allowed = ["APPROVED", "PAUSED", "REJECTED", "PENDING_REVIEW"];
  if (!allowed.includes(newStatus)) throw new Error("Invalid campaign status.");
  const camp = state.campaigns.find((c) => c.id === campaignId);
  if (!camp) throw new Error("Campaign not found.");
  camp.status = newStatus;
  camp.rejectionReason = String(reason || "").trim();
  return camp;
}

export function adminToggleUserStatus(state, targetUserId) {
  if (!state.session.sandboxAdmin) throw new Error("Admin access required.");
  const u = state.users.find((item) => item.userId === targetUserId);
  if (!u) throw new Error("User not found.");
  u.status = u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
  return u;
}

export function submitParticipationProof(state, campaignId, proofHandle, proofNote) {
  const user = state.users.find((u) => u.userId === state.session.userId);
  if (!user) throw new Error("Sign in required.");
  if (user.status === "SUSPENDED") throw new Error("Account is suspended.");
  const camp = state.campaigns.find((c) => c.id === campaignId);
  if (!camp || camp.status !== "APPROVED") throw new Error("Campaign is not active.");
  if (state.submissions.some((s) => s.userId === user.userId && s.campaignId === camp.id && s.status !== "REJECTED")) {
    throw new Error("Already submitted proof for this campaign.");
  }
  if ((camp.participantPoolInr - camp.spentParticipantInr) + 0.01 < camp.rewardPerTaskInr) {
    throw new Error("60% participant pool exhausted.");
  }
  const handle = String(proofHandle || "").trim();
  const note = String(proofNote || "").trim();
  if (handle.length < 2) throw new Error("Enter a valid handle (min 2 chars).");
  if (note.length < 10) throw new Error("Participation summary must be at least 10 chars.");

  const commissionShare = Math.min(
    calculateVerifiedTaskCommission(camp.rewardPerTaskInr),
    Math.max(0, camp.commissionInr - camp.allocatedCommissionInr)
  );
  const sub = {
    id: `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    userId: user.userId,
    userDisplayName: user.displayName,
    campaignId: camp.id,
    campaignTitle: camp.title,
    rewardInr: camp.rewardPerTaskInr,
    commissionShareInr: commissionShare,
    proofHandle: handle,
    proofNote: note,
    status: "PENDING",
    reviewNote: "",
  };
  user.pendingInr += camp.rewardPerTaskInr;
  state.submissions.unshift(sub);
  return sub;
}

export function adminReviewSubmission(state, submissionId, approve, note = "") {
  if (!state.session.sandboxAdmin) throw new Error("Admin access required.");
  const sub = state.submissions.find((s) => s.id === submissionId);
  if (!sub || sub.status !== "PENDING") throw new Error("Submission already reviewed.");
  const user = state.users.find((u) => u.userId === sub.userId);
  const camp = state.campaigns.find((c) => c.id === sub.campaignId);

  if (approve && camp && camp.spentParticipantInr + sub.rewardInr > camp.participantPoolInr + 0.05) {
    throw new Error("Campaign 60% participant pool exceeded.");
  }

  sub.status = approve ? "APPROVED" : "REJECTED";
  sub.reviewNote = note || (approve ? `Verified! ${formatInr(sub.rewardInr)} (60%) credited.` : "Rejected.");
  if (user) {
    user.pendingInr = Math.max(0, user.pendingInr - sub.rewardInr);
  }
  if (approve) {
    const comm = camp
      ? Math.min(sub.commissionShareInr, Math.max(0, camp.commissionInr - camp.allocatedCommissionInr))
      : sub.commissionShareInr;
    if (user) {
      user.balanceInr += sub.rewardInr;
      user.lifetimeInr += sub.rewardInr;
    }
    if (camp) {
      camp.spentParticipantInr = Math.min(camp.participantPoolInr, camp.spentParticipantInr + sub.rewardInr);
      camp.allocatedCommissionInr = Math.min(camp.commissionInr, camp.allocatedCommissionInr + comm);
      camp.completionsCount += 1;
    }
    state.transactions.unshift(
      {
        id: `tx_comm_${Date.now().toString(36)}`,
        userId: sub.userId,
        type: "PLATFORM_COMMISSION",
        title: `Platform Commission (40%): ${sub.campaignTitle}`,
        amountInr: comm,
        commissionInr: comm,
        simulatedOnly: true,
      },
      {
        id: `tx_earn_${Date.now().toString(36)}`,
        userId: sub.userId,
        type: "EARN_TASK",
        title: `Verified: ${sub.campaignTitle} (60% Share)`,
        amountInr: sub.rewardInr,
        commissionInr: comm,
        simulatedOnly: true,
      }
    );
  }
  return sub;
}

export function applyReferralCode(state, code) {
  const user = state.users.find((u) => u.userId === state.session.userId);
  if (!user) throw new Error("Sign in required.");
  if (user.status === "SUSPENDED") throw new Error("Account is suspended.");
  const norm = String(code || "").trim().toUpperCase();
  if (norm.length < 4 || norm.length > 24) throw new Error("Invalid referral code.");
  if (user.referredBy) throw new Error("Referral code already applied.");
  if (user.referralCode === norm) throw new Error("Self-referral is not allowed.");

  user.referredBy = norm;
  user.balanceInr += 25;
  user.lifetimeInr += 25;
  state.referrals.unshift({
    id: `ref_${Date.now().toString(36)}`,
    referrerId: "demo_adv_1",
    referredUserName: user.displayName,
    referralCode: norm,
    bonusInr: 25,
    status: "CREDITED",
  });
  state.transactions.unshift({
    id: `tx_ref_${Date.now().toString(36)}`,
    userId: user.userId,
    type: "REFERRAL_BONUS",
    title: `Demo Referral Bonus (${norm})`,
    amountInr: 25,
    commissionInr: 0,
    simulatedOnly: true,
  });
}

export function requestSimulatedWithdrawal(state, rewardType, amountInr, note = "") {
  const user = state.users.find((u) => u.userId === state.session.userId);
  if (!user) throw new Error("Sign in required.");
  if (user.status === "SUSPENDED") throw new Error("Account is suspended.");
  const amt = Number(amountInr);
  if (!Number.isFinite(amt) || amt < 100) throw new Error("Minimum simulated request is ₹100.");
  if (amt > user.balanceInr + 0.001) throw new Error("Insufficient demo balance.");

  user.balanceInr = Math.max(0, user.balanceInr - amt);
  const wd = {
    id: `wd_${Date.now().toString(36)}`,
    userId: user.userId,
    userDisplayName: user.displayName,
    rewardType: rewardType || "SIMULATED_VOUCHER",
    amountInr: amt,
    note: String(note || "").trim(),
    status: "PENDING",
    simulatedOnly: true,
  };
  state.withdrawals.unshift(wd);
  state.transactions.unshift({
    id: `tx_wd_${Date.now().toString(36)}`,
    userId: user.userId,
    type: "SIMULATED_WITHDRAWAL",
    title: `Demo Withdrawal Request: ${wd.rewardType}`,
    amountInr: -amt,
    commissionInr: 0,
    simulatedOnly: true,
  });
  return wd;
}

export function adminReviewWithdrawal(state, wdId, approve) {
  if (!state.session.sandboxAdmin) throw new Error("Admin access required.");
  const wd = state.withdrawals.find((w) => w.id === wdId);
  if (!wd || wd.status !== "PENDING") throw new Error("Withdrawal already processed.");
  wd.status = approve ? "APPROVED" : "REJECTED";
  if (!approve) {
    const user = state.users.find((u) => u.userId === wd.userId);
    if (user) user.balanceInr += wd.amountInr;
  }
  return wd;
}
