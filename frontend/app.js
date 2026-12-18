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
    hero: document.getElementById('hero'),
    shop: document.getElementById('shop'),
    admin: document.getElementById('admin'),
    adminToken: document.getElementById('adminToken'),
    adminUnlock: document.getElementById('adminUnlock'),
    adminMessage: document.getElementById('adminMessage'),
    adminList: document.getElementById('adminList'),
    categoryOptions: document.getElementById('categoryOptions'),
    productForm: document.getElementById('productForm'),
    saveProduct: document.getElementById('saveProduct'),
    resetProduct: document.getElementById('resetProduct'),
};

const ADMIN_KEY = 'bamboo-admin-token';
const adminState = { products: [] };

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

/* ---------- Admin: product management at #admin ---------- */

function adminToken() {
    return sessionStorage.getItem(ADMIN_KEY) || '';
}

function adminField(name) {
    return el.productForm.elements.namedItem(name);
}

function setAdminMessage(message) {
    el.adminMessage.textContent = message;
}

function route() {
    const onAdmin = location.hash === '#admin';
    el.admin.hidden = !onAdmin;
    el.hero.hidden = onAdmin;
    el.shop.hidden = onAdmin;
    if (onAdmin && adminToken()) {
        loadAdmin();
    }
}

function unlockAdmin() {
    const token = el.adminToken.value.trim();
    if (!token) {
        setAdminMessage('Enter the admin token.');
        return;
    }
    sessionStorage.setItem(ADMIN_KEY, token);
    el.adminToken.value = '';
    loadAdmin();
}

async function loadAdmin() {
    try {
        adminState.products = await api('/products/admin', { headers: { 'X-Admin-Token': adminToken() } });
        renderAdminList();
        renderCategoryOptions();
        setAdminMessage('');
    } catch (error) {
        el.adminList.innerHTML = '';
        setAdminMessage(error.message);
    }
}

function renderCategoryOptions() {
    const categories = [...new Set(adminState.products.map((p) => p.category))];
    el.categoryOptions.innerHTML = categories.map((c) => `<option value="${escapeHtml(c)}"></option>`).join('');
}

function renderAdminList() {
    if (adminState.products.length === 0) {
        el.adminList.innerHTML = '<p class="empty">No products yet. Add your first one above.</p>';
        return;
    }

    el.adminList.innerHTML = adminState.products.map((p) => `
        <div class="admin-row${p.available ? '' : ' unavailable'}">
            <span class="admin-emoji" aria-hidden="true">${escapeHtml(p.emoji || '🥖')}</span>
            <div class="admin-info">
                <strong>${escapeHtml(p.name)}</strong>
                <span>${escapeHtml(p.category)} · ${currency.format(p.price)}${p.available ? '' : ' · hidden from store'}</span>
            </div>
            <button type="button" data-edit="${p.id}">Edit</button>
            <button type="button" class="danger" data-delete="${p.id}">Delete</button>
        </div>`).join('');
}

function fillForm(product) {
    adminField('id').value = product.id;
    adminField('name').value = product.name;
    adminField('category').value = product.category;
    adminField('price').value = product.price;
    adminField('emoji').value = product.emoji || '';
    adminField('description').value = product.description || '';
    adminField('available').checked = product.available;
    el.saveProduct.textContent = 'Save changes';
    adminField('name').focus();
}

function resetForm() {
    el.productForm.reset();
    adminField('id').value = '';
    el.saveProduct.textContent = 'Add product';
}

async function saveProduct(event) {
    event.preventDefault();

    const id = adminField('id').value;
    const body = {
        name: adminField('name').value.trim(),
        category: adminField('category').value.trim(),
        price: Number(adminField('price').value),
        emoji: adminField('emoji').value.trim() || null,
        description: adminField('description').value.trim() || null,
        available: adminField('available').checked,
    };

    if (!body.name || !body.category || !(body.price > 0)) {
        setAdminMessage('Please enter a name, a category and a price above zero.');
        return;
    }

    try {
        await api(id ? `/products/${id}` : '/products', {
            method: id ? 'PUT' : 'POST',
            headers: { 'X-Admin-Token': adminToken() },
            body: JSON.stringify(body),
        });
        resetForm();
        showToast(id ? 'Product updated' : 'Product added');
        await loadAdmin();
        await loadProducts();
    } catch (error) {
        setAdminMessage(error.message);
    }
}

async function deleteProduct(id) {
    const product = adminState.products.find((p) => String(p.id) === id);
    if (!confirm(`Delete "${product?.name ?? 'this product'}"? This cannot be undone.`)) {
        return;
    }

    try {
        await api(`/products/${id}`, { method: 'DELETE', headers: { 'X-Admin-Token': adminToken() } });
        if (adminField('id').value === id) {
            resetForm();
        }
        showToast('Product deleted');
        await loadAdmin();
        await loadProducts();
    } catch (error) {
        setAdminMessage(error.message);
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

    el.adminUnlock.addEventListener('click', unlockAdmin);
    el.productForm.addEventListener('submit', saveProduct);
    el.resetProduct.addEventListener('click', resetForm);
    el.adminList.addEventListener('click', (event) => {
        const edit = event.target.closest('[data-edit]');
        if (edit) {
            fillForm(adminState.products.find((p) => String(p.id) === edit.dataset.edit));
            return;
        }
        const remove = event.target.closest('[data-delete]');
        if (remove) {
            deleteProduct(remove.dataset.delete);
        }
    });
    window.addEventListener('hashchange', route);
}

bindEvents();
renderCart();
loadProducts();
route();
