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
    query: '',
    cart: loadCart(),
    lastOrder: null,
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
    search: document.getElementById('search'),
    goCheckout: document.getElementById('goCheckout'),
    cartSubtotal: document.getElementById('cartSubtotal'),
    checkout: document.getElementById('checkout'),
    checkoutEmpty: document.getElementById('checkoutEmpty'),
    checkoutBody: document.getElementById('checkoutBody'),
    summaryItems: document.getElementById('summaryItems'),
    summarySubtotal: document.getElementById('summarySubtotal'),
    summaryTotal: document.getElementById('summaryTotal'),
    confirmation: document.getElementById('confirmation'),
    confirmOrderId: document.getElementById('confirmOrderId'),
    confirmTotal: document.getElementById('confirmTotal'),
    confirmItems: document.getElementById('confirmItems'),
    confirmAddress: document.getElementById('confirmAddress'),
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
        const fallback = response.status >= 500
            ? 'Our service is temporarily unavailable. Please try again in a moment.'
            : `Request failed (${response.status})`;
        throw new Error(body?.detail || body?.title || fallback);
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

function cartTotal(lines) {
    return lines.reduce((sum, line) => sum + Number(line.product.price) * line.quantity, 0);
}

function filteredProducts() {
    const query = state.query.trim().toLowerCase();
    return state.products.filter((p) => {
        const inCategory = state.category === 'All' || p.category === state.category;
        const matchesQuery = !query
            || p.name.toLowerCase().includes(query)
            || p.category.toLowerCase().includes(query);
        return inCategory && matchesQuery;
    });
}

function productVisual(p) {
    if (p.imageUrl) {
        return `<img class="card-image" src="${escapeHtml(p.imageUrl)}" alt="${escapeHtml(p.name)}" loading="lazy" />`;
    }
    return `<div class="card-emoji" aria-hidden="true">${escapeHtml(p.emoji || '🥖')}</div>`;
}

function renderProducts() {
    const visible = filteredProducts();

    if (visible.length === 0) {
        const query = state.query.trim();
        const message = query
            ? `No products match "${escapeHtml(query)}". Try another name or category.`
            : 'No products available right now. Please check back soon.';
        el.products.innerHTML = `<p class="empty">${message}</p>`;
        return;
    }

    el.products.innerHTML = visible.map((p) => `
        <article class="card">
            ${productVisual(p)}
            <div class="card-body">
                <span class="tag">${escapeHtml(p.category)}</span>
                <h3>${escapeHtml(p.name)}</h3>
                <p>${escapeHtml(p.description)}</p>
                <div class="card-footer">
                    <div>
                        <span class="price">${currency.format(p.price)}</span>
                        <span class="stock${p.available ? '' : ' out'}">${p.available ? 'Available' : 'Sold out'}</span>
                    </div>
                    <button type="button" class="add-button" data-add="${p.id}" ${p.available ? '' : 'disabled'}>Add to cart</button>
                </div>
            </div>
        </article>`).join('');
}

function renderCart() {
    const lines = cartLines();
    const total = cartTotal(lines);
    const count = lines.reduce((sum, line) => sum + line.quantity, 0);

    el.cartCount.textContent = count;
    el.cartSubtotal.textContent = currency.format(total);
    el.cartTotal.textContent = currency.format(total);
    el.goCheckout.disabled = lines.length === 0;

    if (lines.length === 0) {
        el.cartItems.innerHTML = '<p class="empty">Your cart is empty. Add something delicious!</p>';
    } else {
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
                    <button type="button" class="link-button" data-remove="${product.id}">Remove</button>
                </div>
                <div class="line-total">${currency.format(Number(product.price) * quantity)}</div>
            </div>`).join('');
    }

    renderCheckout();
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

function removeFromCart(productId) {
    delete state.cart[String(productId)];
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

function renderCheckout() {
    const lines = cartLines();
    const lastOrder = state.lastOrder;

    el.confirmation.hidden = !lastOrder;
    el.checkoutBody.hidden = Boolean(lastOrder) || lines.length === 0;
    el.checkoutEmpty.hidden = Boolean(lastOrder) || lines.length > 0;
    el.placeOrder.disabled = lines.length === 0;

    if (lastOrder) {
        renderConfirmation(lastOrder);
        return;
    }

    el.summaryItems.innerHTML = lines.map(({ product, quantity }) => `
        <div class="summary-line">
            <span>${escapeHtml(product.name)} × ${quantity}</span>
            <span>${currency.format(Number(product.price) * quantity)}</span>
        </div>`).join('');
    const total = cartTotal(lines);
    el.summarySubtotal.textContent = currency.format(total);
    el.summaryTotal.textContent = currency.format(total);
}

function renderConfirmation(order) {
    el.confirmOrderId.textContent = `#${order.id}`;
    el.confirmTotal.textContent = currency.format(order.total);
    el.confirmItems.innerHTML = order.items.map((item) => `
        <div class="summary-line">
            <span>${escapeHtml(item.productName)} × ${item.quantity}</span>
            <span>${currency.format(item.lineTotal)}</span>
        </div>`).join('');
    el.confirmAddress.textContent = `Delivering to: ${order.deliveryAddress}`;
}

async function placeOrder(event) {
    event.preventDefault();
    el.formMessage.textContent = '';

    const form = new FormData(el.checkoutForm);
    const customerName = String(form.get('customerName') || '').trim();
    const customerPhone = String(form.get('customerPhone') || '').trim();
    const deliveryAddress = String(form.get('deliveryAddress') || '').trim();

    if (!customerName || !customerPhone || !deliveryAddress) {
        el.formMessage.textContent = 'Please enter your name, phone number and delivery address.';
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
            body: JSON.stringify({ customerName, customerPhone, deliveryAddress, items }),
        });
        state.cart = {};
        state.lastOrder = order;
        saveCart();
        el.checkoutForm.reset();
        renderCart();
        el.confirmation.scrollIntoView({ block: 'start' });
        showToast(`Order #${order.id} placed. Thank you!`);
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
    const hash = location.hash;
    const onAdmin = hash === '#admin';
    const onCheckout = hash === '#checkout';

    if (!onCheckout && state.lastOrder) {
        state.lastOrder = null;
    }

    el.admin.hidden = !onAdmin;
    el.checkout.hidden = !onCheckout;
    el.hero.hidden = onAdmin || onCheckout;
    el.shop.hidden = onAdmin || onCheckout;

    if (onCheckout) {
        renderCheckout();
        window.scrollTo({ top: 0 });
    }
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
            <button type="button" data-toggle="${p.id}">${p.available ? 'Hide' : 'Show'}</button>
            <button type="button" class="danger" data-delete="${p.id}">Delete</button>
        </div>`).join('');
}

function toProductBody(product, overrides = {}) {
    return {
        name: product.name,
        category: product.category,
        price: Number(product.price),
        emoji: product.emoji || null,
        description: product.description || null,
        imageUrl: product.imageUrl || null,
        available: product.available,
        ...overrides,
    };
}

async function toggleAvailability(id) {
    const product = adminState.products.find((p) => String(p.id) === id);
    if (!product) return;

    try {
        await api(`/products/${id}`, {
            method: 'PUT',
            headers: { 'X-Admin-Token': adminToken() },
            body: JSON.stringify(toProductBody(product, { available: !product.available })),
        });
        showToast(product.available ? 'Product hidden from store' : 'Product shown in store');
        await loadAdmin();
        await loadProducts();
    } catch (error) {
        setAdminMessage(error.message);
    }
}

function fillForm(product) {
    adminField('id').value = product.id;
    adminField('name').value = product.name;
    adminField('category').value = product.category;
    adminField('price').value = product.price;
    adminField('emoji').value = product.emoji || '';
    adminField('imageUrl').value = product.imageUrl || '';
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
        imageUrl: adminField('imageUrl').value.trim() || null,
        description: adminField('description').value.trim() || null,
        available: adminField('available').checked,
    };

    if (!body.name || !body.category || !(body.price > 0)) {
        setAdminMessage('Please enter a name, a category and a price above zero.');
        return;
    }
    if (body.imageUrl && !/^(https?:\/\/|\/)/.test(body.imageUrl)) {
        setAdminMessage('Image must be a full http(s) link or a path starting with /.');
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
    el.products.innerHTML = '<div class="spinner" role="status" aria-label="Loading products"></div>';
    try {
        state.products = await api('/products');
        hideStatus();
        renderFilters();
        renderProducts();
        renderCart();
    } catch (error) {
        el.products.innerHTML = '';
        el.status.innerHTML = `Could not load products: ${escapeHtml(error.message)} <button type="button" class="retry-button" data-retry>Try again</button>`;
        el.status.classList.add('error');
        el.status.hidden = false;
    }
}

function bindEvents() {
    el.search.addEventListener('input', () => {
        state.query = el.search.value;
        renderProducts();
    });

    el.status.addEventListener('click', (event) => {
        if (event.target.closest('[data-retry]')) {
            loadProducts();
        }
    });

    el.goCheckout.addEventListener('click', () => {
        closeCart();
        location.hash = 'checkout';
    });

    el.cartItems.addEventListener('click', (event) => {
        const remove = event.target.closest('[data-remove]');
        if (remove) {
            removeFromCart(remove.dataset.remove);
        }
    });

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
        const toggle = event.target.closest('[data-toggle]');
        if (toggle) {
            toggleAvailability(toggle.dataset.toggle);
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
