// Carrito de Compras - Check Air HGO
class ShoppingCart {
    constructor() {
        this.cart = JSON.parse(localStorage.getItem('checkAirCart')) || [];
        this.init();
    }

    init() {
        this.bindEvents();
        this.updateCartUI();
        this.setupCheckoutFlow();
    }

    bindEvents() {
        // Toggle carrito
        document.getElementById('cartToggle').addEventListener('click', () => this.toggleCart());
        document.getElementById('cartClose').addEventListener('click', () => this.closeCart());
        document.getElementById('cartOverlay').addEventListener('click', () => this.closeCart());
        document.getElementById('continueShopping').addEventListener('click', () => this.closeCart());

        // Botones agregar al carrito
        document.querySelectorAll('.add-to-cart').forEach(button => {
            button.addEventListener('click', (e) => this.addToCart(e.target));
        });
    }

    setupCheckoutFlow() {
        const checkoutBtn = document.getElementById('checkoutBtn');
        
        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', () => {
                if (this.cart.length === 0) {
                    this.showNotification('Tu carrito está vacío');
                    return;
                }

                // Cerrar el carrito sidebar
                this.closeCart();

                // Verificar si PayPal Integration está disponible
                if (window.paypalIntegration && typeof window.paypalIntegration.openPaymentModal === 'function') {
                    window.paypalIntegration.openPaymentModal();
                } else {
                    console.error('PayPal Integration no está disponible');
                    // Fallback: mostrar modal básico si PayPal no carga
                    this.showBasicPaymentModal();
                }
            });
        }
    }

    addToCart(button) {
        const plan = button.closest('.add-to-cart');
        const item = {
            id: plan.dataset.plan,
            name: plan.dataset.name,
            price: parseFloat(plan.dataset.price),
            type: plan.dataset.type,
            billing: plan.dataset.billing,
            description: plan.dataset.description,
            quantity: 1
        };

        // Verificar si ya existe en el carrito
        const existingItem = this.cart.find(cartItem => cartItem.id === item.id);
        
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            this.cart.push(item);
        }

        this.saveCart();
        this.updateCartUI();
        this.showNotification(`${item.name} agregado al carrito`);
        this.openCart();
    }

    removeFromCart(itemId) {
        this.cart = this.cart.filter(item => item.id !== itemId);
        this.saveCart();
        this.updateCartUI();
        this.showNotification('Producto eliminado del carrito');
    }

    updateCartUI() {
        this.updateCartCount();
        this.updateCartItems();
        this.updateCartSummary();
    }

    updateCartCount() {
        const cartCount = document.getElementById('cartCount');
        const totalItems = this.cart.reduce((sum, item) => sum + item.quantity, 0);
        cartCount.textContent = totalItems;
    }

    updateCartItems() {
        const cartItems = document.getElementById('cartItems');
        const cartEmpty = document.getElementById('cartEmpty');
        const cartSummary = document.getElementById('cartSummary');

        if (this.cart.length === 0) {
            cartEmpty.style.display = 'block';
            cartSummary.style.display = 'none';
            cartItems.innerHTML = '';
            cartItems.appendChild(cartEmpty);
            return;
        }

        cartEmpty.style.display = 'none';
        cartSummary.style.display = 'block';

        cartItems.innerHTML = this.cart.map(item => `
            <div class="cart-item">
                <div class="cart-item-image">
                    <i class="fas fa-wind"></i>
                </div>
                <div class="cart-item-content">
                    <div class="cart-item-header">
                        <h4 class="cart-item-name">${item.name}</h4>
                        <span class="cart-item-price">$${item.price * item.quantity}</span>
                    </div>
                    <p class="cart-item-description">${item.description}</p>
                    <div class="cart-item-meta">
                        <span class="cart-item-type">${item.type === 'subscription' ? 'Suscripción Mensual' : 'Una vez'}</span>
                        <span class="cart-item-quantity">Cantidad: ${item.quantity}</span>
                    </div>
                </div>
                <button class="cart-item-remove" onclick="cart.removeFromCart('${item.id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `).join('');
    }

    updateCartSummary() {
        const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const tax = subtotal * 0.16; // 16% IVA
        const total = subtotal + tax;

        // Guardar en localStorage para PayPal
        localStorage.setItem('cartSubtotal', subtotal.toFixed(2));
        localStorage.setItem('cartTax', tax.toFixed(2));
        localStorage.setItem('cartTotal', total.toFixed(2));
        localStorage.setItem('cartItems', JSON.stringify(this.cart));

        document.getElementById('cartSubtotal').textContent = `$${subtotal.toFixed(2)}`;
        document.getElementById('cartTax').textContent = `$${tax.toFixed(2)}`;
        document.getElementById('cartTotal').textContent = `$${total.toFixed(2)}`;
    }

    toggleCart() {
        document.getElementById('cartSidebar').classList.toggle('active');
        document.getElementById('cartOverlay').classList.toggle('active');
    }

    openCart() {
        document.getElementById('cartSidebar').classList.add('active');
        document.getElementById('cartOverlay').classList.add('active');
    }

    closeCart() {
        document.getElementById('cartSidebar').classList.remove('active');
        document.getElementById('cartOverlay').classList.remove('active');
    }

    showNotification(message) {
        // Remover notificación existente si hay una
        const existingNotification = document.querySelector('.cart-notification');
        if (existingNotification) {
            document.body.removeChild(existingNotification);
        }

        const notification = document.createElement('div');
        notification.className = 'cart-notification active';
        notification.innerHTML = `
            <i class="fas fa-check-circle"></i>
            <span>${message}</span>
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.classList.remove('active');
            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    showBasicPaymentModal() {
        const cartItems = JSON.parse(localStorage.getItem('cartItems') || '[]');
        const total = parseFloat(localStorage.getItem('cartTotal') || '0');
        
        let message = 'Resumen de tu pedido:\n\n';
        cartItems.forEach(item => {
            message += `• ${item.name} - $${item.price}\n`;
        });
        message += `\nTotal: $${total.toFixed(2)}\n\n`;
        message += 'Por el momento, contáctanos directamente para completar tu compra:\n';
        message += '📧 ventas@checkairhgo.com\n';
        message += '📞 +52 771 123 4567';
        
        alert(message);
    }

    saveCart() {
        localStorage.setItem('checkAirCart', JSON.stringify(this.cart));
    }
}

// Inicializar carrito cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    window.cart = new ShoppingCart();
    
    // Verificar si PayPal está cargado después de un tiempo
    setTimeout(() => {
        if (!window.paypalIntegration) {
            console.log('PayPal no se cargó, usando modo fallback');
        }
    }, 3000);
});

// Cerrar carrito con ESC
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        if (window.cart) {
            window.cart.closeCart();
        }
    }
});

// Hacer updateCartUI disponible globalmente para PayPal
window.updateCartUI = function() {
    if (window.cart) {
        window.cart.updateCartUI();
    }
};