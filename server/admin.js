const { initializeApp, cert, applicationDefault } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');

const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) throw new Error('Set FIREBASE_PROJECT_ID on the server.');
const emulator = process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST;
if (emulator && (process.env.VERCEL || projectId !== 'demo-giftlane' ||
    process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080' ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099')) {
    throw new Error('Only the isolated local demo emulators are supported.');
}

const key = process.env.FIREBASE_ADMIN_JSON;
const account = !emulator && key ? JSON.parse(key) : null;
if (account && account.project_id !== projectId) throw new Error('Wrong Firebase project.');
const app = initializeApp({
    projectId,
    credential: account ? cert(account) : applicationDefault()
});
module.exports = { db: getFirestore(app), auth: getAuth(app) };
