const demoProducts = [
  { id: "demo-tee", title: "The Everyday Tee", description: "A soft, easy-wearing staple with room for your own point of view.", category: "Apparel", price: 28, image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85", badge: "Bestseller", variants: ["XS", "S", "M", "L", "XL", "2XL"] },
  { id: "demo-hoodie", title: "Studio Hoodie", description: "A cozy layer for early starts, late finishes, and everything between.", category: "Apparel", price: 58, image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85", badge: "New color", variants: ["S", "M", "L", "XL", "2XL"] },
  { id: "demo-tote", title: "All-Day Tote", description: "A carry-everywhere canvas companion for work, weekends, and the in-between.", category: "Bags", price: 24, image: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=85", badge: "", variants: ["Natural", "Black"] },
  { id: "demo-cap", title: "Off-Duty Cap", description: "An easy finish for sunny walks and no-plan afternoons.", category: "Apparel", price: 26, image: "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=85", badge: "", variants: ["One size"] },
  { id: "demo-mug", title: "Good Morning Mug", description: "A sturdy ceramic favorite for your first sip and your next idea.", category: "Drinkware", price: 22, image: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=85", badge: "Staff pick", variants: ["11 oz", "15 oz"] },
  { id: "demo-crew", title: "Weekend Crewneck", description: "A relaxed-fit layer that earns its spot in the weekly rotation.", category: "Apparel", price: 52, image: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85", badge: "", variants: ["S", "M", "L", "XL", "2XL"] },
  { id: "demo-promo", title: "The Little Extras Set", description: "A cheerful mix of useful branded details for teams, events, and everyday gifting.", category: "Promo", price: 19, image: "https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=900&q=85", badge: "Giftable", variants: ["Set of 3"] },
  { id: "demo-bottle", title: "Take-It-With-You Bottle", description: "A dependable refillable bottle for commutes, desks, and detours.", category: "Drinkware", price: 32, image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=85", badge: "", variants: ["20 oz", "32 oz"] }
];

const storageKey = "iconic-design-shop-cart";
const remoteCartKey = "iconic-design-shop-shopify-cart";
let isShopifyConfigured = false;
const state = {
  products: [],
  collections: [],
  category: "All",
  search: "",
  sort: "featured",
  cart: readCart(),
  shopifyCartId: sessionStorage.getItem(remoteCartKey) || "",
  activeProduct: null,
  toastTimer: null
};

const elements = {
  grid: document.querySelector("#product-grid"),
  resultCount: document.querySelector("#result-count"),
  emptyState: document.querySelector("#empty-state"),
  search: document.querySelector("#search-input"),
  sort: document.querySelector("#sort-select"),
  categoryList: document.querySelector("#category-list"),
  cartCount: document.querySelector("#cart-count"),
  drawerCount: document.querySelector("#drawer-count"),
  drawer: document.querySelector("#cart-drawer"),
  overlay: document.querySelector("#overlay"),
  cartLines: document.querySelector("#cart-lines"),
  cartEmpty: document.querySelector("#cart-empty"),
  cartFooter: document.querySelector("#cart-footer"),
  subtotal: document.querySelector("#cart-subtotal"),
  checkoutNote: document.querySelector("#checkout-note"),
  dialog: document.querySelector("#product-dialog"),
  toast: document.querySelector("#toast")
};

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function formatPrice(amount, currency = "USD") {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(Number(amount) || 0);
}

function getCategory(product) {
  if (product.category) return product.category;
  const type = `${product.productType || ""} ${product.title || ""}`.toLowerCase();
  if (/bag|tote|backpack/.test(type)) return "Bags";
  if (/mug|bottle|drink|cup|tumbler/.test(type)) return "Drinkware";
  if (/shirt|tee|hoodie|sweat|hat|cap|apparel|jacket|sock/.test(type)) return "Apparel";
  return "Promo";
}

function normalizeShopifyProduct(product) {
  const collections = (product.collections?.nodes || []).map((collection) => ({
    title: collection.title,
    handle: collection.handle
  }));
  const variants = (product.variants?.nodes || []).map((variant) => ({
    id: variant.id,
    title: variant.title,
    available: variant.availableForSale,
    price: Number(variant.price.amount),
    currency: variant.price.currencyCode,
    options: (variant.selectedOptions || []).map((option) => `${option.name}: ${option.value}`).join(" / "),
    image: variant.image?.url || product.featuredImage?.url || ""
  }));
  const featuredVariant = variants.find((variant) => variant.available) || variants[0];
  return {
    id: product.id,
    handle: product.handle,
    title: product.title,
    description: product.description,
    category: collections[0]?.title || getCategory(product),
    collections,
    productType: product.productType,
    image: product.featuredImage?.url || featuredVariant?.image || "",
    alt: product.featuredImage?.altText || product.title,
    price: featuredVariant?.price || 0,
    currency: featuredVariant?.currency || "USD",
    variants,
    available: product.availableForSale
  };
}

async function apiRequest(endpoint, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  let response;
  try {
    response = await fetch(endpoint, { ...options, headers });
  } catch {
    throw new Error("Store API is unavailable. Please try again.");
  }
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("Store API returned an unreadable response.");
  }
  if (!response.ok) throw new Error(result.error || `Store request failed (${response.status})`);
  return result;
}

async function loadShopifyCatalog() {
  const products = new Map();
  const collections = new Map();
  let productCursor = null;
  let collectionCursor = null;
  let pageCount = 0;

  do {
    const parameters = new URLSearchParams();
    if (productCursor) parameters.set("productCursor", productCursor);
    if (collectionCursor) parameters.set("collectionCursor", collectionCursor);
    const catalog = await apiRequest(`/api/catalog?${parameters}`);
    catalog.products.nodes.forEach((product) => products.set(product.id, product));
    catalog.collections.nodes.forEach((collection) => collections.set(collection.handle, collection));
    productCursor = catalog.products.pageInfo.hasNextPage ? catalog.products.pageInfo.endCursor : null;
    collectionCursor = catalog.collections.pageInfo.hasNextPage ? catalog.collections.pageInfo.endCursor : null;
    pageCount += 1;
    if (pageCount > 100) throw new Error("Catalog pagination exceeded the safety limit.");
  } while (productCursor || collectionCursor);

  return { products: [...products.values()], collections: [...collections.values()] };
}

async function loadShopifyCart() {
  if (!state.shopifyCartId) return;
  try {
    const result = await apiRequest(`/api/cart?id=${encodeURIComponent(state.shopifyCartId)}`);
    if (!result.cart) throw new Error("Cart not found");
    applyRemoteCart(result.cart);
  } catch {
    sessionStorage.removeItem(remoteCartKey);
    state.shopifyCartId = "";
    state.cart = [];
    state.remoteSubtotal = null;
    renderCart();
  }
}

function applyRemoteCart(cart) {
  state.shopifyCartId = cart.id;
  sessionStorage.setItem(remoteCartKey, cart.id);
  state.cart = (cart.lines?.nodes || []).map((line) => ({
    id: line.id,
    variantId: line.merchandise.id,
    title: line.merchandise.product.title,
    variant: line.merchandise.title,
    image: line.merchandise.product.featuredImage?.url || "",
    price: Number(line.merchandise.price.amount),
    currency: line.merchandise.price.currencyCode,
    quantity: line.quantity
  }));
  state.remoteSubtotal = cart.cost.subtotalAmount;
  renderCart();
}

function getVisibleProducts() {
  const term = state.search.toLowerCase().trim();
  const products = state.products.filter((product) => {
    const matchesCategory = state.category === "All" || (isShopifyConfigured
      ? (product.collections || []).some((collection) => collection.handle === state.category)
      : (state.category === "Promo" ? !["Apparel", "Bags", "Drinkware"].includes(getCategory(product)) : getCategory(product) === state.category));
    const matchesSearch = !term || `${product.title} ${product.description} ${getCategory(product)}`.toLowerCase().includes(term);
    return matchesCategory && matchesSearch;
  });
  if (state.sort === "price-low") products.sort((a, b) => a.price - b.price);
  if (state.sort === "price-high") products.sort((a, b) => b.price - a.price);
  if (state.sort === "name") products.sort((a, b) => a.title.localeCompare(b.title));
  return products;
}

function renderCategoryButtons() {
  if (!isShopifyConfigured) return;
  const categories = [{ title: "All goods", handle: "All" }, ...state.collections];
  elements.categoryList.innerHTML = categories.map((collection) => `
    <button class="category-button${collection.handle === state.category ? " is-active" : ""}" data-category="${escapeHTML(collection.handle)}" type="button">${escapeHTML(collection.title)}</button>`).join("");
}

function renderProducts() {
  const products = getVisibleProducts();
  elements.resultCount.textContent = `${products.length} ${products.length === 1 ? "piece" : "pieces"}`;
  elements.emptyState.hidden = products.length > 0;
  elements.grid.hidden = products.length === 0;
  elements.grid.innerHTML = products.map((product, index) => `
    <article class="product-card" style="animation-delay:${Math.min(index * 45, 270)}ms">
      <button class="product-image-wrap" type="button" data-open-product="${escapeHTML(product.id)}" aria-label="View ${escapeHTML(product.title)}">
        ${product.badge ? `<span class="product-badge">${escapeHTML(product.badge)}</span>` : ""}
        <img class="product-image" src="${escapeHTML(product.image)}" alt="${escapeHTML(product.alt || product.title)}" loading="lazy" />
      </button>
      <div class="product-info">
        <h3 class="product-title">${escapeHTML(product.title)}</h3>
        <p class="product-price">${formatPrice(product.price, product.currency)}</p>
        <p class="product-meta">${escapeHTML(getCategory(product))} · ${product.variants.length ? `${product.variants.length} options` : "Made to order"}</p>
        <button class="product-card-action" type="button" data-open-product="${escapeHTML(product.id)}">Choose options <span aria-hidden="true">↗</span></button>
      </div>
    </article>`).join("");
}

function getProductHandle(product) {
  if (product.handle) return product.handle;
  const titleSlug = String(product.title || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return titleSlug || product.id;
}

function productPath(product) {
  return `/products/${encodeURIComponent(getProductHandle(product))}`;
}

function openProduct(productId, updateHistory = true) {
  const product = state.products.find((item) => item.id === productId);
  if (!product) return;
  state.activeProduct = product;
  if (updateHistory && location.pathname !== productPath(product)) {
    history.pushState({ productId }, "", productPath(product));
  }
  document.querySelector("#dialog-image").src = product.image;
  document.querySelector("#dialog-image").alt = product.alt || product.title;
  document.querySelector("#dialog-category").textContent = getCategory(product);
  document.querySelector("#dialog-title").textContent = product.title;
  document.querySelector("#dialog-price").textContent = `From ${formatPrice(product.price, product.currency)}`;
  document.querySelector("#dialog-description").textContent = product.description || "Made to order and ready to make your own.";
  const select = document.querySelector("#variant-select");
  const options = product.variants;
  document.querySelector("#variant-label").hidden = options.length <= 1 && (!options[0] || options[0].title === "Default Title");
  select.hidden = options.length <= 1 && (!options[0] || options[0].title === "Default Title");
  select.innerHTML = options.map((variant, index) => {
    const label = variant.options || variant.title || variant;
    return `<option value="${index}" ${variant.available === false ? "disabled" : ""}>${escapeHTML(label)}${variant.available === false ? " — Sold out" : ""}</option>`;
  }).join("");
  document.querySelector("#dialog-add").disabled = product.available === false || !options.some((variant) => typeof variant === "string" || variant.available !== false);
  elements.dialog.showModal();
}

function syncProductRoute() {
  const match = location.pathname.match(/^\/products\/([^/]+)\/?$/);
  if (!match) {
    if (elements.dialog.open) elements.dialog.close();
    return;
  }

  let handle;
  try {
    handle = decodeURIComponent(match[1]);
  } catch {
    history.replaceState({}, "", "/");
    return;
  }
  const product = state.products.find((item) => getProductHandle(item) === handle);
  if (!product) {
    history.replaceState({}, "", "/");
    return;
  }
  if (!elements.dialog.open || state.activeProduct?.id !== product.id) openProduct(product.id, false);
}

function saveCart() {
  if (!isShopifyConfigured) localStorage.setItem(storageKey, JSON.stringify(state.cart));
}

function renderCart() {
  const quantity = state.cart.reduce((total, item) => total + item.quantity, 0);
  elements.cartCount.textContent = quantity;
  elements.drawerCount.textContent = `(${quantity})`;
  elements.cartEmpty.classList.toggle("is-visible", state.cart.length === 0);
  elements.cartLines.hidden = state.cart.length === 0;
  elements.cartFooter.hidden = state.cart.length === 0;
  elements.cartLines.innerHTML = state.cart.map((item, index) => `
    <article class="cart-line">
      <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)}" />
      <div class="cart-line-info">
        <h3>${escapeHTML(item.title)}</h3>
        <p>${escapeHTML(item.variant || "One size")}</p>
        <div class="quantity-control" aria-label="Quantity controls">
          <button type="button" data-quantity="-1" data-index="${index}" aria-label="Decrease quantity">−</button>
          <span>${item.quantity}</span>
          <button type="button" data-quantity="1" data-index="${index}" aria-label="Increase quantity">+</button>
        </div>
      </div>
      <div class="cart-line-end"><strong>${formatPrice(item.price * item.quantity, item.currency)}</strong><button class="remove-line" type="button" data-remove="${index}">Remove</button></div>
    </article>`).join("");
  const currency = state.cart[0]?.currency || state.remoteSubtotal?.currencyCode || "USD";
  const subtotal = state.remoteSubtotal ? Number(state.remoteSubtotal.amount) : state.cart.reduce((total, item) => total + item.price * item.quantity, 0);
  document.querySelector("#cart-subtotal").textContent = formatPrice(subtotal, currency);
  elements.checkoutNote.textContent = isShopifyConfigured ? "Secure checkout powered by Shopify." : "Demo bag only. Connect Shopify to accept orders.";
  saveCart();
}

function setCartOpen(open) {
  elements.overlay.hidden = !open;
  elements.drawer.classList.toggle("is-open", open);
  elements.overlay.classList.toggle("is-visible", open);
  elements.drawer.setAttribute("aria-hidden", String(!open));
  document.body.classList.toggle("drawer-open", open);
  if (open) document.querySelector("#close-cart").focus();
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => elements.toast.classList.remove("is-visible"), 2400);
}

async function addToCart() {
  const product = state.activeProduct;
  if (!product) return;
  const variant = product.variants[Number(document.querySelector("#variant-select").value)] || product.variants[0];
  if (!variant) return;
  const variantTitle = typeof variant === "string" ? variant : variant.options || (variant.title === "Default Title" ? "One size" : variant.title);
  const cartItem = {
    variantId: variant.id || `${product.id}-${variantTitle}`,
    title: product.title,
    variant: variantTitle || "One size",
    image: variant.image || product.image,
    price: variant.price ?? product.price,
    currency: variant.currency || product.currency || "USD",
    quantity: 1
  };
  const button = document.querySelector("#dialog-add");
  button.disabled = true;
  try {
    if (isShopifyConfigured) {
      const result = await apiRequest("/api/cart", {
        method: "POST",
        body: JSON.stringify({
          cartId: state.shopifyCartId || null,
          lines: [{ merchandiseId: variant.id, quantity: 1 }]
        })
      });
      applyRemoteCart(result.cart);
    } else {
      const existing = state.cart.find((item) => item.variantId === variant.id);
      if (existing) existing.quantity += 1;
      else state.cart.push(cartItem);
      renderCart();
    }
    elements.dialog.close();
    showToast(`${product.title} added to your bag`);
  } catch (error) {
    showToast(error.message || "Couldn't add that item. Please try again.");
  } finally {
    button.disabled = false;
  }
}

async function updateRemoteLine(index, quantity, remove = false) {
  const line = state.cart[index];
  if (!line || !state.shopifyCartId) return;
  try {
    const result = remove || quantity < 1
      ? await apiRequest("/api/cart", { method: "DELETE", body: JSON.stringify({ cartId: state.shopifyCartId, lineIds: [line.id] }) })
      : await apiRequest("/api/cart", { method: "PATCH", body: JSON.stringify({ cartId: state.shopifyCartId, lines: [{ id: line.id, quantity }] }) });
    applyRemoteCart(result.cart);
  } catch (error) {
    showToast(error.message || "Couldn't update the bag.");
  }
}

async function changeQuantity(index, amount) {
  const item = state.cart[index];
  if (!item) return;
  const nextQuantity = item.quantity + amount;
  if (isShopifyConfigured) return updateRemoteLine(index, nextQuantity, nextQuantity < 1);
  if (nextQuantity < 1) state.cart.splice(index, 1);
  else item.quantity = nextQuantity;
  renderCart();
}

async function removeFromCart(index) {
  if (isShopifyConfigured) return updateRemoteLine(index, 0, true);
  state.cart.splice(index, 1);
  renderCart();
}

function checkout() {
  if (!isShopifyConfigured) {
    showToast("Demo checkout is off. Connect Shopify to place orders.");
    return;
  }
  if (!state.shopifyCartId) {
    showToast("Add an item before checking out.");
    return;
  }
  elements.checkoutNote.textContent = "Opening secure Shopify checkout…";
  apiRequest(`/api/cart?id=${encodeURIComponent(state.shopifyCartId)}`)
    .then(({ cart }) => { if (cart?.checkoutUrl) window.location.assign(cart.checkoutUrl); else throw new Error("Checkout link unavailable"); })
    .catch((error) => { elements.checkoutNote.textContent = error.message || "Checkout is temporarily unavailable."; });
}

function chooseCategory(category) {
  state.category = category;
  document.querySelectorAll(".category-button").forEach((button) => button.classList.toggle("is-active", button.dataset.category === category));
  renderProducts();
}

function bindEvents() {
  elements.search.addEventListener("input", (event) => { state.search = event.target.value; renderProducts(); });
  elements.sort.addEventListener("change", (event) => { state.sort = event.target.value; renderProducts(); });
  elements.categoryList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (button) chooseCategory(button.dataset.category);
  });
  document.querySelectorAll("[data-nav-category]").forEach((link) => link.addEventListener("click", () => {
    const requestedCategory = link.dataset.navCategory;
    if (!isShopifyConfigured) return chooseCategory(requestedCategory);
    const normalizedRequest = requestedCategory.toLowerCase();
    const collection = state.collections.find((item) => `${item.title} ${item.handle}`.toLowerCase().includes(normalizedRequest));
    chooseCategory(collection?.handle || "All");
  }));
  elements.grid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-open-product]");
    if (button) openProduct(button.dataset.openProduct);
  });
  document.querySelector("#reset-filters").addEventListener("click", () => {
    state.search = "";
    elements.search.value = "";
    chooseCategory("All");
  });
  document.querySelector("#dialog-add").addEventListener("click", addToCart);
  document.querySelector("#close-product").addEventListener("click", () => elements.dialog.close());
  elements.dialog.addEventListener("close", () => {
    if (location.pathname.startsWith("/products/")) history.replaceState({}, "", "/");
  });
  elements.dialog.addEventListener("click", (event) => { if (event.target === elements.dialog) elements.dialog.close(); });
  document.querySelector("#open-cart").addEventListener("click", () => setCartOpen(true));
  document.querySelector("#close-cart").addEventListener("click", () => setCartOpen(false));
  document.querySelector("#continue-shopping").addEventListener("click", () => setCartOpen(false));
  elements.overlay.addEventListener("click", () => setCartOpen(false));
  elements.cartLines.addEventListener("click", (event) => {
    const quantityButton = event.target.closest("[data-quantity]");
    const removeButton = event.target.closest("[data-remove]");
    if (quantityButton) changeQuantity(Number(quantityButton.dataset.index), Number(quantityButton.dataset.quantity));
    if (removeButton) removeFromCart(Number(removeButton.dataset.remove));
  });
  document.querySelector("#checkout-button").addEventListener("click", checkout);
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") setCartOpen(false); });
  window.addEventListener("popstate", syncProductRoute);
}

async function initialize() {
  document.querySelector("#year").textContent = new Date().getFullYear();
  bindEvents();
  try {
    const status = await apiRequest("/api/status");
    isShopifyConfigured = Boolean(status.configured);
  } catch {
    isShopifyConfigured = false;
  }
  if (isShopifyConfigured) {
    state.cart = [];
    state.remoteSubtotal = null;
    renderCart();
    elements.grid.innerHTML = '<p class="loading-state">A moment, finding the good stuff…</p>';
    try {
      const catalog = await loadShopifyCatalog();
      state.collections = catalog.collections;
      state.products = catalog.products.map(normalizeShopifyProduct).filter((product) => product.image);
      renderCategoryButtons();
      await loadShopifyCart();
    } catch (error) {
      state.products = [];
      elements.grid.innerHTML = `<p class="loading-state">${escapeHTML(error.message)} Check the server environment and Shopify Storefront API settings.</p>`;
      showToast("Couldn't load the Shopify catalog.");
      return;
    }
  } else {
    state.collections = [];
    state.products = demoProducts;
    renderCart();
  }
  renderProducts();
  syncProductRoute();
}

initialize();