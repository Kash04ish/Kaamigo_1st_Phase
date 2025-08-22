require('dotenv').config(); // ← Make sure this is FIRST

const admin = require("firebase-admin");

// Initialize Firebase Admin SDK using environment variable
let serviceAccount;
try {
  // Parse the Firebase service account from environment variable
  serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
} catch (error) {
  console.error("Error parsing Firebase credentials from environment variable:", error);
  throw new Error("Invalid or missing Firebase credentials in environment variable");
}

console.log("Firebase Project ID:", serviceAccount?.project_id || "Not found");

// Initialize Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const auth = admin.auth();
const db = admin.firestore();

module.exports = {
  admin,
  auth,
  db,
};
