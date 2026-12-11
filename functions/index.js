const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getDatabase } = require("firebase-admin/database");

initializeApp();

const REGION = "us-central1";
const auth = getAuth();
const db = getDatabase();

function requireCreator(request) {
  if (!request.auth || request.auth.token.creator !== true ||
      request.auth.token.role !== "CREATOR") {
    throw new HttpsError("permission-denied", "Creator access required.");
  }
}

function cleanUsername(value) {
  return String(value || "").trim();
}

function usernameEmail(username) {
  return `${username.toLowerCase()}@alyzsonic.app`;
}

function validExpiry(value) {
  return /^\d{2}-\d{2}-\d{4}$/.test(String(value || ""));
}

exports.createAccount = onCall({ region: REGION }, async (request) => {
  requireCreator(request);
  const { username, password, expired, role } = request.data || {};
  const name = cleanUsername(username);
  const accountRole = String(role || "USER").toUpperCase();

  if (!/^[A-Za-z0-9_]{3,24}$/.test(name)) {
    throw new HttpsError("invalid-argument", "Username tidak valid.");
  }
  if (typeof password !== "string" || password.length < 6) {
    throw new HttpsError("invalid-argument", "Password minimal 6 karakter.");
  }
  if (!validExpiry(expired)) {
    throw new HttpsError("invalid-argument", "Format expired harus DD-MM-YYYY.");
  }
  if (!["USER", "ADMIN", "MODERATOR"].includes(accountRole)) {
    throw new HttpsError("invalid-argument", "Role tidak valid.");
  }

  const key = name.toLowerCase();
  const indexRef = db.ref(`usernameIndex/${key}`);
  const existing = await indexRef.get();
  if (existing.exists()) {
    throw new HttpsError("already-exists", "Username sudah digunakan.");
  }

  let userRecord;
  try {
    userRecord = await auth.createUser({
      email: usernameEmail(name),
      password,
      displayName: name
    });
  } catch (error) {
    if (error.code === "auth/email-already-exists") {
      throw new HttpsError("already-exists", "Akun dengan username ini sudah ada.");
    }
    throw new HttpsError("internal", error.message || "Gagal membuat akun.");
  }

  try {
    await db.ref().update({
      [`users/${userRecord.uid}`]: {
        uid: userRecord.uid,
        username: name,
        role: accountRole,
        expired,
        createdAt: Date.now()
      },
      [`usernameIndex/${key}`]: userRecord.uid
    });
  } catch (error) {
    await auth.deleteUser(userRecord.uid).catch(() => {});
    throw new HttpsError("internal", "Gagal menyimpan profil akun.");
  }

  return { success: true, uid: userRecord.uid, username: name };
});

exports.deleteAccount = onCall({ region: REGION }, async (request) => {
  requireCreator(request);
  const uid = String((request.data || {}).uid || "").trim();
  if (!uid) throw new HttpsError("invalid-argument", "UID wajib diisi.");
  if (uid === request.auth.uid) {
    throw new HttpsError("failed-precondition", "Akun Creator sendiri tidak boleh dihapus.");
  }

  let user;
  try {
    user = await auth.getUser(uid);
  } catch (error) {
    if (error.code === "auth/user-not-found") {
      throw new HttpsError("not-found", "Akun tidak ditemukan.");
    }
    throw error;
  }
  if (user.customClaims && user.customClaims.creator === true) {
    throw new HttpsError("permission-denied", "Akun Creator tidak boleh dihapus.");
  }

  const username = user.displayName || (user.email || "").split("@")[0];
  await auth.deleteUser(uid);
  await db.ref().update({
    [`users/${uid}`]: null,
    [`usernameIndex/${String(username).toLowerCase()}`]: null
  });
  return { success: true };
});

exports.setGlobalMessage = onCall({ region: REGION }, async (request) => {
  requireCreator(request);
  const message = String((request.data || {}).message || "").trim();
  await db.ref("globalMessage").set({
    message,
    updatedAt: Date.now(),
    updatedBy: request.auth.uid
  });
  return { success: true };
});
