// js/firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-analytics.js";

// Tu configuración de Firebase - USA TUS CREDENCIALES REALES
const firebaseConfig = {
  apiKey: "AIzaSyCxD_9P3ZXik3ABqN1BCMelbfsCGZgjezE",
  authDomain: "check-air-hgo.firebaseapp.com",
  projectId: "check-air-hgo",
  storageBucket: "check-air-hgo.firebasestorage.app",
  messagingSenderId: "5441399433",
  appId: "1:5441399433:web:44ef820150fa4ce69a3458",
  measurementId: "G-D8FFENV89F"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Inicializar servicios
export const auth = getAuth(app);
export const db = getFirestore(app);
export const analytics = getAnalytics(app);

console.log("✅ Firebase configurado correctamente");