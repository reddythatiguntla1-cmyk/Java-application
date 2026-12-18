const API_BASE = '/api';
const CART_KEY = 'bamboo-bakery-cart';
const MAX_QTY = 99;

const currency = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
});

const state = {
    products: [],
    category: 'All',
    cart: loadCart(),
};

const el = {
    filters: document.getElementById('filters'),
    products: document.getElementById('products'),
    status: document.getElementById('status'),
    cart: document.getElementById('cart'),
    cartToggle: document.getElementById('cartToggle'),
    cartClose: document.getElementById('cartClose'),
    cartItems: document.getElementById('cartItems'),
    cartCount: document.getElementById('cartCount'),
    cartTotal: document.getElementById('cartTotal'),
    checkoutForm: document.getElementById('checkoutForm'),
    placeOrder: document.getElementById('placeOrder'),
    formMessage: document.getElementById('formMessage'),
    overlay: document.getElementById('overlay'),
    toast: document.getElementById('toast'),
};

/** The cart maps product id -> quantity and is kept in localStorage between visits. */
function loadCart() {
    try {
        return JSON.parse(localStorage.getItem(CART_KEY)) || {};
    } catch {
        return {};
    }
}

function saveCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

async function api(path, options = {}) {
    const response = await fetch(API_BASE + path, {
        ...options,
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(body?.detail || body?.title || `Request failed (${response.status})`);
    }
    return body;
}

function showStatus(message, isError = false) {
    el.status.textContent = message;
    el.status.classList.toggle('error', isError);
    el.status.hidden = false;
}

function hideStatus() {
    el.status.hidden = true;
}

let toastTimer;
function showToast(message, isError = false) {
    el.toast.textContent = message;
    el.toast.classList.toggle('error', isError);
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, 3500);
}

function cartLines() {
    return Object.entries(state.cart)
        .map(([id, quantity]) => ({
            product: state.products.find((p) => String(p.id) === id),
            quantity,
        }))
        .filter((line) => line.product);
}

function renderFilters() {
    const categories = ['All', ...new Set(state.products.map((p) => p.category))];
    el.filters.innerHTML = categories
        .map((c) => `<button type="button" class="chip${c === state.category ? ' active' : ''}" data-category="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
        .join('');
}

function renderProducts() {
    const visible = state.category === 'All'
        ? state.products
        : state.products.filter((p) => p.category === state.category);

    if (visible.length === 0) {
        el.products.innerHTML = '<p class="empty">No products available right now. Please check back soon.</p>';
        return;
    }

    el.products.innerHTML = visible.map((p) => `
        <article class="card">
            <div class="card-emoji" aria-hidden="true">${escapeHtml(p.emoji || '🥖')}</div>
            <div class="card-body">
                <span class="tag">${escapeHtml(p.category)}</span>
                <h3>${escapeHtml(p.name)}</h3>
                <p>${escapeHtml(p.description)}</p>
                <div class="card-footer">
                    <span class="price">${currency.format(p.price)}</span>
                    <button type="button" class="add-button" data-add="${p.id}">Add to cart</button>
                </div>
            </div>
        </article>`).join('');
}

function renderCart() {
    const lines = cartLines();
    const total = lines.reduce((sum, line) => sum + Number(line.product.price) * line.quantity, 0);
    const count = lines.reduce((sum, line) => sum + line.quantity, 0);

    el.cartCount.textContent = count;
    el.cartTotal.textContent = currency.format(total);
    el.placeOrder.disabled = lines.length === 0;

    if (lines.length === 0) {
        el.cartItems.innerHTML = '<p class="empty">Your cart is empty. Add something delicious!</p>';
        return;
    }

    el.cartItems.innerHTML = lines.map(({ product, quantity }) => `
        <div class="cart-line">
            <div class="line-emoji" aria-hidden="true">${escapeHtml(product.emoji || '🥖')}</div>
            <div>
                <div class="line-name">${escapeHtml(product.name)}</div>
                <div class="line-price">${currency.format(product.price)} each</div>
                <div class="qty">
                    <button type="button" data-change="${product.id}" data-delta="-1" aria-label="Decrease quantity">−</button>
                    <span>${quantity}</span>
                    <button type="button" data-change="${product.id}" data-delta="1" aria-label="Increase quantity">+</button>
                </div>
            </div>
            <div class="line-total">${currency.format(Number(product.price) * quantity)}</div>
        </div>`).join('');
}

function changeQuantity(productId, delta) {
    const key = String(productId);
    const next = Math.min(MAX_QTY, (state.cart[key] || 0) + delta);
    if (next <= 0) {
        delete state.cart[key];
    } else {
        state.cart[key] = next;
    }
    saveCart();
    renderCart();
}

function openCart() {
    el.cart.classList.add('open');
    el.cart.setAttribute('aria-hidden', 'false');
    el.overlay.hidden = false;
}

function closeCart() {
    el.cart.classList.remove('open');
    el.cart.setAttribute('aria-hidden', 'true');
    el.overlay.hidden = true;
}

async function placeOrder(event) {
    event.preventDefault();
    el.formMessage.textContent = '';

    const form = new FormData(el.checkoutForm);
    const customerName = String(form.get('customerName') || '').trim();
    const customerPhone = String(form.get('customerPhone') || '').trim();

    if (!customerName || !customerPhone) {
        el.formMessage.textContent = 'Please enter your name and phone number.';
        return;
    }

    const items = cartLines().map(({ product, quantity }) => ({ productId: product.id, quantity }));
    if (items.length === 0) {
        el.formMessage.textContent = 'Your cart is empty.';
        return;
    }

    el.placeOrder.disabled = true;
    el.placeOrder.textContent = 'Placing order…';

    try {
        const order = await api('/orders', {
            method: 'POST',
            body: JSON.stringify({ customerName, customerPhone, items }),
        });
        state.cart = {};
        saveCart();
        el.checkoutForm.reset();
        renderCart();
        closeCart();
        showToast(`Order #${order.id} placed! Total ${currency.format(order.total)}. Thank you 🥳`);
    } catch (error) {
        el.formMessage.textContent = error.message;
    } finally {
        el.placeOrder.textContent = 'Place order';
        el.placeOrder.disabled = cartLines().length === 0;
    }
}

async function loadProducts() {
    showStatus('Loading our bakery menu…');
    try {
        state.products = await api('/products');
        hideStatus();
        renderFilters();
        renderProducts();
        renderCart();
    } catch (error) {
        showStatus(`Could not load products: ${error.message}`, true);
    }
}

function bindEvents() {
    el.filters.addEventListener('click', (event) => {
        const chip = event.target.closest('[data-category]');
        if (!chip) return;
        state.category = chip.dataset.category;
        renderFilters();
        renderProducts();
    });

    el.products.addEventListener('click', (event) => {
        const button = event.target.closest('[data-add]');
        if (!button) return;
        changeQuantity(button.dataset.add, 1);
        showToast('Added to cart 🛒');
    });

    el.cartItems.addEventListener('click', (event) => {
        const button = event.target.closest('[data-change]');
        if (!button) return;
        changeQuantity(button.dataset.change, Number(button.dataset.delta));
    });

    el.cartToggle.addEventListener('click', openCart);
    el.cartClose.addEventListener('click', closeCart);
    el.overlay.addEventListener('click', closeCart);
    el.checkoutForm.addEventListener('submit', placeOrder);
}

bindEvents();
renderCart();
loadProducts();
