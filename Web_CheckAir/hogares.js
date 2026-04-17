// hogares.js - Sistema de reseñas dinámicas para Firebase
import { auth, db } from './js/firebase-config.js';
import { 
    collection, 
    addDoc, 
    updateDoc, 
    deleteDoc, 
    doc, 
    query, 
    orderBy, 
    onSnapshot,
    serverTimestamp 
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";

// Referencias a elementos del DOM
const reviewFormContainer = document.getElementById('review-form-container');
const loginPrompt = document.getElementById('login-prompt');
const reviewsContainer = document.getElementById('reviews-container');
const addReviewForm = document.getElementById('add-review-form');
const reviewText = document.getElementById('review-text');
const reviewLocation = document.getElementById('review-location');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

// Estado global
let currentUser = null;
let editingReviewId = null;

// Inicializar sistema de reseñas
function initReviewsSystem() {
    console.log("🔄 Iniciando sistema de reseñas...");

    // Escuchar cambios de autenticación
    onAuthStateChanged(auth, (user) => {
        console.log("🔐 Estado de autenticación:", user ? `Usuario: ${user.email}` : "No user");
        currentUser = user;
        updateUIForAuthState();
        loadReviews();
    });

    // Manejar envío del formulario
    addReviewForm.addEventListener('submit', handleReviewSubmit);
    
    // Manejar cancelación de edición
    cancelEditBtn.addEventListener('click', cancelEdit);
}

// Actualizar UI según estado de autenticación
function updateUIForAuthState() {
    if (currentUser) {
        reviewFormContainer.style.display = 'block';
        loginPrompt.style.display = 'none';
    } else {
        reviewFormContainer.style.display = 'none';
        loginPrompt.style.display = 'block';
    }
}

// Cargar reseñas desde Firestore
function loadReviews() {
    console.log("📥 Cargando reseñas desde Firestore...");
    reviewsContainer.innerHTML = '<div class="loading-reviews"><i class="fas fa-spinner fa-spin"></i><span>Cargando reseñas...</span></div>';

    const q = query(collection(db, "reviews"), orderBy("createdAt", "desc"));
    
    onSnapshot(q, (snapshot) => {
        console.log(`📊 Se encontraron ${snapshot.size} reseñas`);
        reviewsContainer.innerHTML = '';
        
        if (snapshot.empty) {
            showEmptyState();
            return;
        }

        snapshot.forEach((doc) => {
            const review = doc.data();
            const reviewElement = createReviewElement(doc.id, review);
            reviewsContainer.appendChild(reviewElement);
        });
    }, (error) => {
        console.error("❌ Error cargando reseñas:", error);
        reviewsContainer.innerHTML = '<div class="empty-reviews"><i class="fas fa-exclamation-triangle"></i><p>Error al cargar las reseñas</p></div>';
    });
}

// Crear elemento HTML para una reseña
function createReviewElement(reviewId, review) {
    const reviewCard = document.createElement('div');
    reviewCard.className = 'testimonial-card review-card';
    
    const isOwner = currentUser && currentUser.uid === review.userId;
    
    reviewCard.innerHTML = `
        <div class="review-content">
            <i class="fas fa-quote-left"></i>
            <p class="review-text">${review.text}</p>
            <div class="review-meta">
                <span class="review-author">${review.userName || 'Usuario'}</span>
                ${review.location ? `<span class="review-location">${review.location}</span>` : ''}
                <span class="review-date">${formatDate(review.createdAt)}</span>
            </div>
        </div>
        ${isOwner ? `
            <div class="review-actions">
                <button class="btn-edit" data-review="${reviewId}" title="Editar reseña">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-delete" data-review="${reviewId}" title="Eliminar reseña">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        ` : ''}
    `;

    // Agregar event listeners para los botones de acción
    if (isOwner) {
        const editBtn = reviewCard.querySelector('.btn-edit');
        const deleteBtn = reviewCard.querySelector('.btn-delete');
        
        editBtn.addEventListener('click', () => editReview(reviewId, review));
        deleteBtn.addEventListener('click', () => deleteReview(reviewId));
    }

    return reviewCard;
}

// Manejar envío del formulario de reseña
async function handleReviewSubmit(e) {
    e.preventDefault();
    
    if (!currentUser) {
        alert('Por favor inicia sesión para agregar una reseña.');
        return;
    }

    const text = reviewText.value.trim();
    const location = reviewLocation.value.trim();

    if (!text) {
        alert('Por favor escribe tu reseña.');
        return;
    }

    if (text.length < 10) {
        alert('La reseña debe tener al menos 10 caracteres.');
        return;
    }

    const submitBtn = addReviewForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    try {
        // Mostrar loading
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Publicando...';
        submitBtn.disabled = true;

        const reviewData = {
            text: text,
            location: location,
            userId: currentUser.uid,
            userEmail: currentUser.email,
            userName: currentUser.displayName || currentUser.email.split('@')[0],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        };

        if (editingReviewId) {
            // Actualizar reseña existente
            await updateDoc(doc(db, "reviews", editingReviewId), {
                text: text,
                location: location,
                updatedAt: serverTimestamp()
            });
            editingReviewId = null;
            cancelEditBtn.style.display = 'none';
        } else {
            // Agregar nueva reseña
            await addDoc(collection(db, "reviews"), reviewData);
        }

        // Limpiar formulario
        addReviewForm.reset();
        
    } catch (error) {
        console.error('Error guardando reseña:', error);
        alert('Error al guardar la reseña. Por favor intenta de nuevo.');
    } finally {
        // Restaurar botón
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

// Editar reseña
function editReview(reviewId, review) {
    editingReviewId = reviewId;
    reviewText.value = review.text;
    reviewLocation.value = review.location || '';
    
    // Actualizar UI para edición
    const submitBtn = addReviewForm.querySelector('button[type="submit"]');
    submitBtn.innerHTML = '<i class="fas fa-save"></i> Actualizar Reseña';
    cancelEditBtn.style.display = 'inline-block';
    
    // Scroll al formulario
    reviewFormContainer.scrollIntoView({ behavior: 'smooth' });
    reviewText.focus();
}

// Cancelar edición
function cancelEdit() {
    editingReviewId = null;
    addReviewForm.reset();
    const submitBtn = addReviewForm.querySelector('button[type="submit"]');
    submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Publicar Reseña';
    cancelEditBtn.style.display = 'none';
}

// Eliminar reseña
async function deleteReview(reviewId) {
    if (!confirm('¿Estás seguro de que quieres eliminar esta reseña?')) {
        return;
    }

    try {
        await deleteDoc(doc(db, "reviews", reviewId));
    } catch (error) {
        console.error('Error eliminando reseña:', error);
        alert('Error al eliminar la reseña. Por favor intenta de nuevo.');
    }
}

// Formatear fecha
function formatDate(timestamp) {
    if (!timestamp) return '';
    
    const date = timestamp.toDate();
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Hoy';
    if (diffDays === 2) return 'Ayer';
    if (diffDays <= 7) return `Hace ${diffDays - 1} días`;
    
    return date.toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Mostrar estado vacío
function showEmptyState() {
    reviewsContainer.innerHTML = `
        <div class="empty-reviews">
            <i class="fas fa-comments"></i>
            <h3>No hay reseñas aún</h3>
            <p>Sé el primero en compartir tu experiencia con Check Air HGO</p>
        </div>
    `;
}

// ===== CÓDIGO EXISTENTE DE ANIMACIONES (MANTENER) =====
document.addEventListener('DOMContentLoaded', function() {
    // Inicializar sistema de reseñas
    initReviewsSystem();
    
    // Mantener tus animaciones existentes
    const benefitCards = document.querySelectorAll('.benefit-card');
    benefitCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = `opacity 0.6s ease ${index * 0.2}s, transform 0.6s ease ${index * 0.2}s`;
    });

    const groupCards = document.querySelectorAll('.group-card');
    groupCards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateX(-30px)';
        card.style.transition = `opacity 0.6s ease ${index * 0.15}s, transform 0.6s ease ${index * 0.15}s`;
    });

    // Intersection Observer para animaciones
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0) translateX(0)';
            }
        });
    }, observerOptions);

    // Observar todos los elementos animables
    document.querySelectorAll('.benefit-card, .group-card, .process-step, .testimonial-card, .plan-card').forEach(el => {
        observer.observe(el);
    });

    // Contadores animados para estadísticas
    const stats = document.querySelectorAll('.cta-stats .number');
    stats.forEach(stat => {
        const target = parseInt(stat.textContent);
        let current = 0;
        const increment = target / 60;
        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                current = target;
                clearInterval(timer);
            }
            stat.textContent = Math.floor(current) + (stat.textContent.includes('+') ? '+' : '');
        }, 30);
    });

    // Efecto hover mejorado para el dashboard familiar
    const familyDashboard = document.querySelector('.family-dashboard');
    if (familyDashboard) {
        familyDashboard.addEventListener('mouseenter', function() {
            this.style.transform = 'perspective(1000px) rotateY(0deg) scale(1.02)';
        });
        
        familyDashboard.addEventListener('mouseleave', function() {
            this.style.transform = 'perspective(1000px) rotateY(-5deg) scale(1)';
        });
    }

    // Simulación de cambios en métricas del dashboard
    function simulateMetrics() {
        const metrics = document.querySelectorAll('.metric .value');
        if (metrics.length > 0) {
            setInterval(() => {
                metrics.forEach(metric => {
                    if (metric.classList.contains('safe')) {
                        // Simular pequeñas variaciones en las métricas
                        const currentValue = parseInt(metric.textContent);
                        const variation = Math.random() * 4 - 2; // -2 to +2
                        const newValue = Math.max(1, Math.round(currentValue + variation));
                        metric.textContent = newValue + (metric.textContent.includes('µg') ? ' µg/m³' : 
                                                       metric.textContent.includes('ppm') ? ' ppm' : 
                                                       metric.textContent.includes('°C') ? '°C' : '%');
                    }
                });
            }, 5000);
        }
    }

    simulateMetrics();

    // Smooth scroll para enlaces internos
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
});

// Efectos de carga suave
window.addEventListener('load', function() {
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.5s ease';
    
    setTimeout(() => {
        document.body.style.opacity = '1';
    }, 100);
});