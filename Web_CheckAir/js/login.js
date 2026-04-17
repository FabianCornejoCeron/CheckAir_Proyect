// js/login.js - Funcionalidad específica para la página de login
import { auth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from './auth.js';
import { db } from './firebase-config.js';
import { doc, setDoc } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const showRegisterBtn = document.getElementById('showRegisterBtn');
    const showLoginBtn = document.getElementById('showLoginBtn');
    const errorMessage = document.getElementById('errorMessage');
    const successMessage = document.getElementById('successMessage');

    // Alternar entre login y registro
    showRegisterBtn.addEventListener('click', showRegisterForm);
    showLoginBtn.addEventListener('click', showLoginForm);

    // Manejar envío del formulario de login
    loginForm.addEventListener('submit', handleLogin);

    // Manejar envío del formulario de registro
    registerForm.addEventListener('submit', handleRegister);

    function showRegisterForm() {
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
        showRegisterBtn.style.display = 'none';
        showLoginBtn.style.display = 'block';
        hideMessages();
    }

    function showLoginForm() {
        registerForm.style.display = 'none';
        loginForm.style.display = 'block';
        showLoginBtn.style.display = 'none';
        showRegisterBtn.style.display = 'block';
        hideMessages();
    }

    async function handleLogin(e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const rememberMe = document.getElementById('rememberMe').checked;

        try {
            showLoading(loginForm);
            hideMessages();

            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            console.log('✅ Login exitoso:', user.email);
            showSuccess('¡Inicio de sesión exitoso! Redirigiendo...');
            
            // Redirigir al index después de 1 segundo
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);

        } catch (error) {
            console.error('❌ Error en login:', error);
            showError(getErrorMessage(error));
        } finally {
            hideLoading(loginForm);
        }
    }

    async function handleRegister(e) {
        e.preventDefault();
        
        const name = document.getElementById('registerName').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        const confirmPassword = document.getElementById('registerConfirmPassword').value;
        const userType = document.getElementById('userType').value;

        // Validaciones
        if (password !== confirmPassword) {
            showError('Las contraseñas no coinciden');
            return;
        }

        if (password.length < 6) {
            showError('La contraseña debe tener al menos 6 caracteres');
            return;
        }

        if (!userType) {
            showError('Por favor selecciona un tipo de usuario');
            return;
        }

        try {
            showLoading(registerForm);
            hideMessages();

            // Crear usuario en Authentication
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // Guardar información adicional en Firestore
            await setDoc(doc(db, "users", user.uid), {
                nombre: name,
                email: email,
                tipo: userType,
                fechaRegistro: new Date(),
                plan: userType === 'empresa' ? 'premium' : 'basico'
            });

            console.log('✅ Usuario registrado exitosamente:', user.email);
            showSuccess('¡Cuenta creada exitosamente! Redirigiendo...');
            
            // Redirigir al index después de 2 segundos
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);

        } catch (error) {
            console.error('❌ Error en registro:', error);
            showError(getErrorMessage(error));
        } finally {
            hideLoading(registerForm);
        }
    }

    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.style.display = 'block';
        successMessage.style.display = 'none';
    }

    function showSuccess(message) {
        successMessage.textContent = message;
        successMessage.style.display = 'block';
        errorMessage.style.display = 'none';
    }

    function hideMessages() {
        errorMessage.style.display = 'none';
        successMessage.style.display = 'none';
    }

    function showLoading(form) {
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Procesando...';
        submitBtn.disabled = true;
        submitBtn.setAttribute('data-original-text', originalText);
    }

    function hideLoading(form) {
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.getAttribute('data-original-text');
        if (originalText) {
            submitBtn.innerHTML = originalText;
        }
        submitBtn.disabled = false;
    }

    function getErrorMessage(error) {
        switch (error.code) {
            case 'auth/invalid-email':
                return 'El correo electrónico no es válido.';
            case 'auth/user-disabled':
                return 'Esta cuenta ha sido deshabilitada.';
            case 'auth/user-not-found':
                return 'No existe una cuenta con este correo.';
            case 'auth/wrong-password':
                return 'La contraseña es incorrecta.';
            case 'auth/email-already-in-use':
                return 'Ya existe una cuenta con este correo electrónico.';
            case 'auth/weak-password':
                return 'La contraseña es demasiado débil. Debe tener al menos 6 caracteres.';
            case 'auth/network-request-failed':
                return 'Error de conexión. Verifica tu internet.';
            case 'auth/too-many-requests':
                return 'Demasiados intentos fallidos. Intenta más tarde.';
            default:
                return 'Error al procesar la solicitud. Intenta nuevamente.';
        }
    }

    console.log("✅ Login.js cargado correctamente");
});