const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

initializeApp();

const CLIENT_ID = "16038920661479813200";
const USER_JSON_HOST = "user.phone.email";

exports.verifyPhoneEmailLogin = onCall(
  { region: "asia-south1", maxInstances: 5 },
  async (request) => {
    const suppliedUrl = request.data && request.data.user_json_url;
    if (typeof suppliedUrl !== "string" || suppliedUrl.length > 500) {
      throw new HttpsError("invalid-argument", "Invalid verification response.");
    }

    let parsed;
    try {
      parsed = new URL(suppliedUrl);
    } catch (_) {
      throw new HttpsError("invalid-argument", "Invalid verification URL.");
    }

    // Only fetch the exact host and path pattern supplied by Phone.email.
    if (
      parsed.protocol !== "https:" ||
      parsed.hostname !== USER_JSON_HOST ||
      parsed.port ||
      parsed.username ||
      parsed.password ||
      !/^\/user_[A-Za-z0-9_-]+\.json$/.test(parsed.pathname) ||
      parsed.search ||
      parsed.hash
    ) {
      throw new HttpsError("permission-denied", "Untrusted verification URL.");
    }

    let response;
    try {
      response = await fetch(parsed.toString(), {
        method: "GET",
        redirect: "error",
        signal: AbortSignal.timeout(8000),
        headers: { "Accept": "application/json" }
      });
    } catch (_) {
      throw new HttpsError("unavailable", "Phone verification provider could not be reached.");
    }

    if (!response.ok) {
      throw new HttpsError("permission-denied", "Phone verification could not be confirmed.");
    }

    let verified;
    try {
      verified = await response.json();
    } catch (_) {
      throw new HttpsError("data-loss", "Invalid provider response.");
    }

    const countryCode = String(verified.user_country_code || "").replace(/\s/g, "");
    const digits = String(verified.user_phone_number || "").replace(/\D/g, "");
    if (countryCode !== "+91" || !/^[6-9]\d{9}$/.test(digits)) {
      throw new HttpsError("permission-denied", "Only valid Indian mobile numbers are supported.");
    }

    const phone = "+91" + digits;
    const legacyEmail = `${digits}@srludo.com`;
    const auth = getAuth();
    let userRecord;

    // Preserve the existing Firebase Auth UID for old password-based accounts.
    try {
      userRecord = await auth.getUserByEmail(legacyEmail);
    } catch (err) {
      if (err.code !== "auth/user-not-found") {
        throw new HttpsError("internal", "Could not load the existing account.");
      }
      try {
        userRecord = await auth.createUser({
          email: legacyEmail,
          emailVerified: true,
          disabled: false
        });
      } catch (createErr) {
        if (createErr.code === "auth/email-already-exists") {
          userRecord = await auth.getUserByEmail(legacyEmail);
        } else {
          throw new HttpsError("internal", "Could not create the account.");
        }
      }
    }

    const customToken = await auth.createCustomToken(userRecord.uid, {
      phone_verified: true,
      phone_number: phone
    });

    return { customToken, phone };
  }
);
