import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDY-uYiFJErf1DQW8Gjs87i-3aPmWpcgMU",
  authDomain: "rota-alem-das-aguas.firebaseapp.com",
  projectId: "rota-alem-das-aguas",
  storageBucket: "rota-alem-das-aguas.firebasestorage.app",
  messagingSenderId: "1046784904559",
  appId: "1:1046784904559:web:cc48cdb1294bbacbd62c9a"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);
export const db = getFirestore(app);
