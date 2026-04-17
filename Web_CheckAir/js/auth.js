// js/auth.js - VERSIÓN CORREGIDA
import { db } from './firebase-config.js';
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";
import { auth } from './firebase-config.js';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";

// Observador de estado de autenticación
onAuthStateChanged(auth, (user) => {
  if (user) {
    // Usuario está logueado
    console.log("Usuario logueado:", user.email);
    updateNavbar(user);
  } else {
    // Usuario no está logueado
    console.log("Usuario no logueado");
    updateNavbar(null);
  }
});

// Función para actualizar la navbar - VERSIÓN CORREGIDA
async function updateNavbar(user) {
    const loginItem = document.getElementById('login-item');
    const userItem = document.getElementById('user-item');
    const usernameSpan = document.getElementById('username');
    
    if (!loginItem || !userItem) {
        console.log("❌ No se encontraron los elementos de la navbar");
        return;
    }
    
    if (user) {
        try {
            // Obtener datos adicionales del usuario desde Firestore
            const userDoc = await getDoc(doc(db, "users", user.uid));
            let userName = user.email.split('@')[0];
            
            if (userDoc.exists()) {
                const userData = userDoc.data();
                userName = userData.nombre || userName;
            }
            
            // Actualizar la UI
            if (usernameSpan) {
                usernameSpan.textContent = userName;
            }
            loginItem.style.display = 'none';
            userItem.style.display = 'block';
            
            // Agregar evento para cerrar sesión
            const logoutBtn = userItem.querySelector('.logout-btn');
            if (logoutBtn) {
                logoutBtn.addEventListener('click', handleLogout);
            }
            
        } catch (error) {
            console.error("Error al cargar datos del usuario:", error);
        }
        
    } else {
        // Usuario no logueado
        loginItem.style.display = 'block';
        userItem.style.display = 'none';
    }
}

// Función para cerrar sesión
async function handleLogout(e) {
  if (e) e.preventDefault();
  
  try {
    await signOut(auth);
    console.log("Sesión cerrada correctamente");
    // La navbar se actualizará automáticamente por el onAuthStateChanged
  } catch (error) {
    console.error("Error al cerrar sesión:", error);
  }
}

// Exportar funciones para usarlas en otros archivos
export { auth, signInWithEmailAndPassword, createUserWithEmailAndPassword, handleLogout };