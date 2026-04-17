// paypal.js - Integración con PayPal
class PayPalIntegration {
    constructor() {
        this.paypalButtons = null;
        this.init();
    }

    init() {
        this.loadPayPalSDK();
        this.setupEventListeners();
    }

    loadPayPalSDK() {
        // Cargar el SDK de PayPal - REEMPLAZA ESTE CLIENT ID CON UNO REAL
        const clientId = 'ATu_Client_ID_Real_Aqui'; // ⚠️ REEMPLAZA ESTO ⚠️
        const script = document.createElement('script');
        script.src = `https://www.paypal.com/sdk/js?client-id=${clientId}&currency=MXN`;
        script.addEventListener('load', () => {
            console.log('✅ PayPal SDK cargado correctamente');
            this.initializePayPalButtons();
        });
        script.addEventListener('error', () => {
            console.error('❌ Error al cargar PayPal SDK');
            this.showPayPalError();
        });
        document.head.appendChild(script);
    }

    setupEventListeners() {
        // Métodos de pago
        document.querySelectorAll('.method-option').forEach(option => {
            option.addEventListener('click', (e) => {
                this.selectPaymentMethod(e.currentTarget.dataset.method);
            });
        });

        // Cerrar modal
        document.getElementById('paymentClose')?.addEventListener('click', () => {
            this.closePaymentModal();
        });

        document.getElementById('paymentOverlay')?.addEventListener('click', () => {
            this.closePaymentModal();
        });

        // Confirmar transferencia
        document.getElementById('confirmTransfer')?.addEventListener('click', () => {
            this.processBankTransfer();
        });

        // Términos y condiciones
        document.getElementById('agreeTerms')?.addEventListener('change', (e) => {
            this.togglePaymentButtons(e.target.checked);
        });
    }

    selectPaymentMethod(method) {
        // Remover clase active de todos los métodos
        document.querySelectorAll('.method-option').forEach(option => {
            option.classList.remove('active');
        });

        // Agregar clase active al método seleccionado
        document.querySelector(`[data-method="${method}"]`).classList.add('active');

        // Mostrar sección correspondiente
        document.getElementById('paypalSection').style.display = method === 'paypal' ? 'block' : 'none';
        document.getElementById('transferSection').style.display = method === 'transfer' ? 'block' : 'none';

        // Si es PayPal y ya está cargado, renderizar botones
        if (method === 'paypal' && window.paypal) {
            this.renderPayPalButtons();
        }
    }

    initializePayPalButtons() {
        if (!window.paypal) {
            console.error('PayPal SDK no está disponible');
            this.showPayPalError();
            return;
        }
        console.log('✅ PayPal SDK inicializado correctamente');
    }

    renderPayPalButtons() {
        const paypalContainer = document.getElementById('paypal-button-container');
        
        if (!paypalContainer) {
            console.error('No se encontró el contenedor de PayPal');
            return;
        }

        // Limpiar contenedor anterior
        paypalContainer.innerHTML = '';

        try {
            this.paypalButtons = window.paypal.Buttons({
                style: {
                    layout: 'vertical',
                    color: 'blue',
                    shape: 'rect',
                    label: 'paypal',
                    height: 48
                },

                createOrder: (data, actions) => {
                    return this.createPayPalOrder(actions);
                },

                onApprove: (data, actions) => {
                    return this.capturePayPalOrder(data, actions);
                },

                onError: (err) => {
                    this.handlePayPalError(err);
                },

                onCancel: (data) => {
                    this.handlePayPalCancel(data);
                },

                onInit: (data, actions) => {
                    // Habilitar/deshabilitar basado en términos
                    this.togglePayPalButtons(document.getElementById('agreeTerms').checked);
                }

            });

            this.paypalButtons.render('#paypal-button-container');
            console.log('✅ Botones de PayPal renderizados');

        } catch (error) {
            console.error('❌ Error al renderizar botones de PayPal:', error);
            this.showPayPalError();
        }
    }

    showPayPalError() {
        const paypalContainer = document.getElementById('paypal-button-container');
        if (paypalContainer) {
            paypalContainer.innerHTML = `
                <div class="paypal-error">
                    <p>⚠️ PayPal no está disponible temporalmente</p>
                    <button class="btn btn-outline" onclick="paypalIntegration.selectPaymentMethod('transfer')">
                        Usar Transferencia Bancaria
                    </button>
                    <p class="error-note">O contáctanos: ventas@checkairhgo.com</p>
                </div>
            `;
        }
    }

    async createPayPalOrder(actions) {
        try {
            const cartItems = JSON.parse(localStorage.getItem('cartItems') || '[]');
            const total = parseFloat(localStorage.getItem('cartTotal') || '0');
            
            if (cartItems.length === 0) {
                throw new Error('El carrito está vacío');
            }

            // Crear array de items para PayPal
            const items = cartItems.map(item => ({
                name: item.name.substring(0, 127),
                description: item.description.substring(0, 127),
                quantity: "1",
                unit_amount: {
                    currency_code: "MXN",
                    value: item.price.toString()
                }
            }));

            // Calcular subtotal
            const itemTotal = cartItems.reduce((sum, item) => sum + parseFloat(item.price), 0);
            const tax = total - itemTotal;

            const orderData = {
                purchase_units: [{
                    amount: {
                        currency_code: "MXN",
                        value: total.toFixed(2),
                        breakdown: {
                            item_total: {
                                currency_code: "MXN",
                                value: itemTotal.toFixed(2)
                            },
                            tax_total: {
                                currency_code: "MXN",
                                value: tax.toFixed(2)
                            }
                        }
                    },
                    items: items,
                    description: "Check Air HGO - Monitoreo de Calidad del Aire"
                }],
                application_context: {
                    shipping_preference: "NO_SHIPPING",
                    user_action: "PAY_NOW",
                    brand_name: "Check Air HGO",
                    locale: "es-MX"
                }
            };

            console.log('Creando orden PayPal:', orderData);
            return actions.order.create(orderData);

        } catch (error) {
            console.error('Error creating PayPal order:', error);
            this.showPaymentError('Error al crear la orden: ' + error.message);
            throw error;
        }
    }

    async capturePayPalOrder(data, actions) {
        try {
            console.log('Capturando orden PayPal:', data.orderID);
            const order = await actions.order.capture();
            console.log('✅ Orden capturada:', order);
            
            this.showPaymentSuccess(order);
            this.clearCart();
            await this.sendOrderToBackend(order);
            
        } catch (error) {
            console.error('Error capturing PayPal order:', error);
            this.showPaymentError('Error al procesar el pago. Por favor intenta de nuevo.');
        }
    }

    handlePayPalError(err) {
        console.error('❌ Error de PayPal:', err);
        this.showPaymentError('Ocurrió un error con PayPal. Por favor intenta con otro método de pago.');
    }

    handlePayPalCancel(data) {
        console.log('❌ Pago cancelado por el usuario:', data);
        this.showPaymentMessage('Pago cancelado. Puedes intentar con otro método de pago.');
    }

    async processBankTransfer() {
        if (!document.getElementById('agreeTerms').checked) {
            alert('Por favor acepta los términos y condiciones para continuar.');
            return;
        }

        try {
            const orderNumber = 'CAH-' + Date.now();
            this.showBankTransferConfirmation(orderNumber);
            await this.sendBankTransferOrder(orderNumber);
            
        } catch (error) {
            console.error('Error processing bank transfer:', error);
            this.showPaymentError('Error al procesar la transferencia.');
        }
    }

    async sendOrderToBackend(orderData) {
        // Aquí integras con tu backend - esto es opcional por ahora
        try {
            console.log('Enviando orden al backend:', orderData);
            // Ejemplo:
            // const response = await fetch('/api/orders', {
            //     method: 'POST',
            //     headers: { 'Content-Type': 'application/json' },
            //     body: JSON.stringify({
            //         payment_method: 'paypal',
            //         paypal_order_id: orderData.id,
            //         amount: orderData.purchase_units[0].amount.value,
            //         items: JSON.parse(localStorage.getItem('cartItems') || '[]')
            //     })
            // });
        } catch (error) {
            console.error('Error sending order to backend:', error);
        }
    }

    async sendBankTransferOrder(orderNumber) {
        // Aquí integras con tu backend para transferencia
        try {
            console.log('Enviando orden de transferencia:', orderNumber);
            // Ejemplo similar al de arriba
        } catch (error) {
            console.error('Error sending bank transfer order:', error);
        }
    }

    showPaymentSuccess(order) {
        this.closePaymentModal();
        alert(`¡Pago exitoso! 🎉\n\nTu orden #${order.id} ha sido procesada.\nTe hemos enviado un correo con los detalles.`);
        // window.location.href = 'gracias.html?order=' + order.id;
    }

    showBankTransferConfirmation(orderNumber) {
        this.closePaymentModal();
        alert(`¡Pedido confirmado! 📧\n\nNúmero de orden: ${orderNumber}\n\nBanco: BBVA\nCLABE: 0123 4567 8901 2345 67\n\nEnvía tu comprobante a pagos@checkairhgo.com\n\nTe contactaremos para activar tu servicio.`);
        this.clearCart();
    }

    showPaymentError(message) {
        alert('❌ ' + message);
    }

    showPaymentMessage(message) {
        alert(message);
    }

    togglePaymentButtons(checked) {
        const transferButton = document.getElementById('confirmTransfer');
        if (transferButton) {
            transferButton.disabled = !checked;
        }
        this.togglePayPalButtons(checked);
    }

    togglePayPalButtons(checked) {
        const paypalContainer = document.getElementById('paypal-button-container');
        if (paypalContainer && this.paypalButtons) {
            // En una implementación real, podrías habilitar/deshabilitar los botones de PayPal
            paypalContainer.style.opacity = checked ? '1' : '0.5';
        }
    }

    clearCart() {
        localStorage.removeItem('checkAirCart');
        localStorage.removeItem('cartItems');
        localStorage.removeItem('cartSubtotal');
        localStorage.removeItem('cartTax');
        localStorage.removeItem('cartTotal');
        
        if (window.updateCartUI) {
            window.updateCartUI();
        }
    }

    openPaymentModal() {
        this.updateOrderSummary();
        document.getElementById('paymentModal').classList.add('active');
        document.getElementById('paymentOverlay').classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    closePaymentModal() {
        document.getElementById('paymentModal').classList.remove('active');
        document.getElementById('paymentOverlay').classList.remove('active');
        document.body.style.overflow = 'auto';
    }

    updateOrderSummary() {
        const cartItems = JSON.parse(localStorage.getItem('cartItems') || '[]');
        const subtotal = parseFloat(localStorage.getItem('cartSubtotal') || '0');
        const tax = parseFloat(localStorage.getItem('cartTax') || '0');
        const total = parseFloat(localStorage.getItem('cartTotal') || '0');

        const orderItems = document.getElementById('orderItems');
        if (orderItems) {
            orderItems.innerHTML = '';
            cartItems.forEach(item => {
                const itemElement = document.createElement('div');
                itemElement.className = 'order-item';
                itemElement.innerHTML = `
                    <span>${item.name}</span>
                    <span>$${item.price}</span>
                `;
                orderItems.appendChild(itemElement);
            });
        }

        document.getElementById('orderSubtotal').textContent = `$${subtotal.toFixed(2)}`;
        document.getElementById('orderTax').textContent = `$${tax.toFixed(2)}`;
        document.getElementById('orderTotal').textContent = `$${total.toFixed(2)}`;
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    console.log('Inicializando PayPal Integration...');
    window.paypalIntegration = new PayPalIntegration();
});