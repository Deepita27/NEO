'use client';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// =================================================================================
// --------------------------------- IMPORTANT ---------------------------------
// =================================================================================
//
// You must replace this placeholder configuration with your own Firebase project
// configuration. You can find it in your Firebase project settings.
//
// 1. Go to your Firebase project: https://console.firebase.google.com/
// 2. Click the gear icon > Project settings.
// 3. In the "Your apps" card, select your web app.
// 4. In the "SDK setup and configuration" section, find the `firebaseConfig` object.
// 5. Copy the entire object and paste it here, replacing the object below.
//
// =================================================================================
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID",
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

export { app, db };
