// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// This file defines the Firebase configuration and initializes the Firebase services.
// To support data residency, this configuration would point to a specific regional instance (e.g., a project hosted in 'asia-southeast1').
// Multiple deployment configurations (e.g., for EU, US, SG regions) would be managed via environment variables and CI/CD pipelines.

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};


// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

// Data Recovery Policy: Automated daily backups of the Firestore database are maintained.
// RPO (Recovery Point Objective): 24 hours.
// RTO (Recovery Time Objective): 2 hours for critical financial data.
// Recovery procedures are tested quarterly.

export { app, db };
