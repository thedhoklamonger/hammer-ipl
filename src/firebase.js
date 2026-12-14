// ============================================================
// FIREBASE SETUP — the only file you need to edit.
//
// 1. Go to https://console.firebase.google.com and create a project
//    (call it anything — "the-hammer" works). The IPL edition can share
//    the all-time Hammer's project: it uses its own "iplrooms" node.
// 2. In the project: Build → Realtime Database → Create database
//    (choose a location near you; start in locked mode, we'll add
//    rules from database.rules.json in this repo).
// 3. Project settings (gear icon) → Your apps → Web app (</> icon)
//    → register the app → copy the firebaseConfig object it shows you
//    → paste it over the placeholder below.
// ============================================================

import { initializeApp } from "firebase/app";
import { getDatabase, ref } from "firebase/database";

export const firebaseConfig = {
  apiKey: "AIzaSyDC2skgNCeyPG0tkeCzCUGT8yXiIfBw0Jg",
  authDomain: "the-hammer-e0c7b.firebaseapp.com",
  databaseURL: "https://the-hammer-e0c7b-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "the-hammer-e0c7b",
  storageBucket: "the-hammer-e0c7b.firebasestorage.app",
  messagingSenderId: "1050862717922",
  appId: "1:1050862717922:web:1aec0b53560a22e32e87bb"
};

export const fbReady = () =>
  !!firebaseConfig.apiKey && firebaseConfig.apiKey !== "PASTE_YOUR_CONFIG_HERE";

let db = null;
function getDb() {
  if (!db) db = getDatabase(initializeApp(firebaseConfig));
  return db;
}

// The IPL edition keeps its rooms under "iplrooms" so its 4-letter codes can never collide
// with the all-time Hammer's rooms in the same Firebase database.
export const roomRef = (code) => ref(getDb(), `iplrooms/${code}/state`);
export const actionsRef = (code) => ref(getDb(), `iplrooms/${code}/actions`);
export const actionRef = (code, cid) => ref(getDb(), `iplrooms/${code}/actions/${cid}`);
