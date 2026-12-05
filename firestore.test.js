const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE_UID = "alice_uid_1";
const BOB_UID = "bob_uid_2";
const ADMIN_UID = "admin_uid_9";
const ADMIN_EMAIL = "dudweprakashdudve@gmail.com";

const [emulatorHost, emulatorPortStr] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085").split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  if (testEnv) {
    await testEnv.clearFirestore();
  }
});

function nowPast() {
  return new Date(Date.now() - 2000);
}

test("Unauthenticated users are denied across all INR collections", async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(unauthDb.collection("campaigns").where("status", "==", "APPROVED").get());
  await assertFails(unauthDb.collection("users").doc(ALICE_UID).get());
  await assertFails(unauthDb.collection("submissions").where("userId", "==", ALICE_UID).get());
  await assertFails(unauthDb.collection("withdrawals").where("userId", "==", ALICE_UID).get());
});

test("User profile enforces ₹50 demo welcome credit and blocks INR balance inflation", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const ts = nowPast();

  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).set({
      userId: ALICE_UID,
      displayName: "Alice Creator",
      phoneMasked: "+•• ••••• 3210",
      role: "USER",
      status: "ACTIVE",
      balanceInr: 50,
      pendingInr: 0,
      lifetimeInr: 50,
      referralCode: "EARN-ALICE1",
      referralCount: 0,
      createdAt: ts,
      updatedAt: ts,
    })
  );

  // Cannot inflate own balance
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      balanceInr: 50000,
      updatedAt: new Date(Date.now() - 500),
    })
  );

  // Cannot self-assign ADMIN
  await assertFails(
    aliceDb.collection("users").doc(BOB_UID).set({
      userId: BOB_UID,
      displayName: "Attacker",
      role: "ADMIN",
      status: "ACTIVE",
      balanceInr: 50,
      pendingInr: 0,
      lifetimeInr: 50,
      referralCode: "EARN-ATK1",
      referralCount: 0,
      createdAt: ts,
      updatedAt: ts,
    })
  );
});

test("Campaigns enforce 40/60 INR split (₹100 -> ₹40 commission + ₹60 pool) and terms acceptance", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, { email: ADMIN_EMAIL, email_verified: true }).firestore();
  const ts = nowPast();

  // Tampered 10/90 split rejected
  await assertFails(
    aliceDb.collection("campaigns").doc("camp_bad_split").set({
      advertiserId: ALICE_UID,
      advertiserName: "Alice",
      title: "Tampered Split Campaign",
      category: "APPS",
      targetUrl: "https://example.com/app",
      description: "Testing invalid commission split rejection in rules.",
      status: "PENDING_REVIEW",
      budgetInr: 100,
      commissionInr: 10,
      participantPoolInr: 90,
      rewardPerTaskInr: 15,
      spentParticipantInr: 0,
      allocatedCommissionInr: 0,
      completionsCount: 0,
      sponsoredDisclosure: true,
      termsAccepted: true,
      createdAt: ts,
      updatedAt: ts,
    })
  );

  // Valid ₹100 budget -> ₹40 platform commission + ₹60 participant allocation
  await assertSucceeds(
    aliceDb.collection("campaigns").doc("camp_100").set({
      advertiserId: ALICE_UID,
      advertiserName: "Alice Studio",
      title: "FocusPulse ₹100 Launch Campaign",
      category: "APPS",
      targetUrl: "https://focuspulse.example.com",
      description: "Explore FocusPulse and submit honest UX participation feedback.",
      status: "PENDING_REVIEW",
      budgetInr: 100,
      commissionInr: 40,
      participantPoolInr: 60,
      rewardPerTaskInr: 15,
      spentParticipantInr: 0,
      allocatedCommissionInr: 0,
      completionsCount: 0,
      sponsoredDisclosure: true,
      termsAccepted: true,
      createdAt: ts,
      updatedAt: ts,
    })
  );

  // Admin approves campaign
  await assertSucceeds(
    adminDb.collection("campaigns").doc("camp_100").update({
      status: "APPROVED",
      updatedAt: new Date(Date.now() - 400),
    })
  );
});

test("Task proof submission and verify-only Admin allocation succeed", async () => {
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  const adminDb = testEnv.authenticatedContext(ADMIN_UID, { email: ADMIN_EMAIL, email_verified: true }).firestore();
  const ts = nowPast();

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().collection("campaigns").doc("camp_live").set({
      advertiserId: ALICE_UID,
      advertiserName: "Alice Studio",
      title: "Creator Channel ₹100 Campaign",
      category: "YOUTUBE",
      targetUrl: "https://youtube.com/@earnpro_demo",
      description: "Watch the full walkthrough video and share genuine feedback.",
      status: "APPROVED",
      budgetInr: 100,
      commissionInr: 40,
      participantPoolInr: 60,
      rewardPerTaskInr: 60,
      spentParticipantInr: 0,
      allocatedCommissionInr: 0,
      completionsCount: 0,
      sponsoredDisclosure: true,
      termsAccepted: true,
      createdAt: ts,
      updatedAt: ts,
    });
  });

  await assertSucceeds(
    bobDb.collection("submissions").doc("sub_1").set({
      userId: BOB_UID,
      userDisplayName: "Bob",
      campaignId: "camp_live",
      campaignTitle: "Creator Channel ₹100 Campaign",
      advertiserId: ALICE_UID,
      rewardInr: 60,
      commissionShareInr: 40,
      proofHandle: "@bob_dev",
      proofNote: "Watched the full 4-minute video and wrote honest review feedback.",
      status: "PENDING",
      createdAt: ts,
      updatedAt: ts,
    })
  );

  // Non-admin cannot verify/allocate
  await assertFails(
    bobDb.collection("submissions").doc("sub_1").update({
      status: "APPROVED",
      updatedAt: new Date(Date.now() - 300),
    })
  );

  // Admin verifies submission & updates campaign spent/commission
  await assertSucceeds(
    adminDb.collection("submissions").doc("sub_1").update({
      status: "APPROVED",
      reviewNote: "Verified legitimate participation.",
      updatedAt: new Date(Date.now() - 200),
    })
  );

  await assertSucceeds(
    adminDb.collection("campaigns").doc("camp_live").update({
      spentParticipantInr: 60,
      allocatedCommissionInr: 40,
      completionsCount: 1,
      updatedAt: new Date(Date.now() - 200),
    })
  );
});

test("Demo-only simulated ₹ withdrawals enforce simulatedOnly=true", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const ts = nowPast();

  await assertSucceeds(
    aliceDb.collection("withdrawals").doc("wd_inr_1").set({
      userId: ALICE_UID,
      userDisplayName: "Alice",
      rewardType: "SIMULATED_VOUCHER",
      amountInr: 100,
      note: "Demo-only simulated voucher test",
      status: "PENDING",
      simulatedOnly: true,
      createdAt: ts,
      updatedAt: ts,
    })
  );

  // Reject if simulatedOnly=false
  await assertFails(
    aliceDb.collection("withdrawals").doc("wd_inr_bad").set({
      userId: ALICE_UID,
      userDisplayName: "Alice",
      rewardType: "SIMULATED_VOUCHER",
      amountInr: 100,
      status: "PENDING",
      simulatedOnly: false,
      createdAt: ts,
      updatedAt: ts,
    })
  );
});
