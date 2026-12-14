import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { initializeFirestore, connectFirestoreEmulator } from "firebase/firestore";

// Retrieve configuration from .env.local
const firebaseConfig = {
    apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
    authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
    storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.REACT_APP_FIREBASE_APP_ID
};

// Initialize Firebase
const local = process.env.REACT_APP_USE_EMULATORS === 'true';
if (local && !['localhost', '127.0.0.1'].includes(window.location.hostname)) {
    throw new Error('Emulators require localhost');
}
const app = initializeApp(local ? {
    projectId: 'demo-giftlane', apiKey: 'demo-key', authDomain: 'localhost', appId: 'demo-app'
} : firebaseConfig);

// Initialize Authentication
const auth = getAuth(app);

// In development, use WebChannel's XHR transport to avoid fetch stream aborts.
// useFetchStreams is an internal SDK option. Recheck it when upgrading Firebase.
const db = initializeFirestore(app, process.env.NODE_ENV === 'development'
    ? { useFetchStreams: false }
    : {});

if (local) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

// Export Firebase services
export { auth, db };
