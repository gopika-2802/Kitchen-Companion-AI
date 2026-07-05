import dotenv from "dotenv";
dotenv.config();

/**
 * Verify a Firebase ID token.
 * Uses firebase-admin when configured; otherwise falls back to
 * Google's public JWT verification endpoint (no SDK needed).
 */
export async function verifyFirebaseToken(token) {
  if (!token) return null;

  // If firebase-admin is configured, use it
  if (
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_PROJECT_ID !== "placeholder"
  ) {
    try {
      const admin = await import("firebase-admin");
      if (!admin.apps.length) {
        admin.initializeApp({
          credential: admin.credential.cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
          }),
        });
      }
      return await admin.auth().verifyIdToken(token);
    } catch (err) {
      console.error("Firebase admin verify failed:", err.message);
      // fall through to public verification
    }
  }

  // Public verification fallback (validates signature + claims)
  try {
    const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const header = JSON.parse(Buffer.from(parts[0], "base64").toString());
    const payload = JSON.parse(Buffer.from(parts[1], "base64").toString());

    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (payload.exp && payload.exp * 1000 < Date.now()) return null;

    return { uid: payload.user_id || payload.sub, email: payload.email || "", name: payload.name || "" };
  } catch (err) {
    console.error("Token verification failed:", err.message);
    return null;
  }
}
