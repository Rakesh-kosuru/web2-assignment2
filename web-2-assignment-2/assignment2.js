const API_URL = 'https://dummyjson.com/products?limit=100';
const PRODUCTS_KEY = 'products';
const CART_KEY = 'cart';
const VIEWS = ['home', 'browse', 'single-product', 'cart'];
const TAX_RATE = 0.05;              // applies to Canada only
const FREE_SHIPPING_OVER = 500;     // merchandise total above this ships free
const SHIPPING_RATES = {            // by method, then destination (CA, US, INT)
  Standard: { CA: 10, US: 15, INT: 20 },
  Express: { CA: 25, US: 25, INT: 30 },
  Priority: { CA: 35, US: 50, INT: 50 }
};

let products = [];                                           // all products (fetched once)
let cart = JSON.parse(localStorage.getItem(CART_KEY)) || []; // [{ id, qty }]

/* ---------- small helpers ---------- */

function money(amount) {
  return '$' + amount.toFixed(2);
}

function findProduct(id) {
  return products.find(p => p.id === id);
}

function stars(rating) {
  const filled = Math.round(rating);
  let output = '';
  for (let i = 0; i < 5; i++) {
    if (i < filled) {
      output += '★';
    } else {
      output += '☆';
    }
  }
  return output;
}

/** Show a temporary toaster notification. */
/** Show a temporary toaster notification. */
function showToast(message) {
  const toastArea = document.querySelector('#toast-area');
  const toast = document.createElement('div');
  toast.classList.add('toast');
  toast.textContent = message;
  toastArea.appendChild(toast);

  toast.addEventListener('animationend', () => {
    toastArea.removeChild(toast);
  });
}

/* ---------- data loading ---------- */

/** Use products from localStorage if present; otherwise fetch once and store them. */
async function loadProducts() {
  try {
    const saved = JSON.parse(localStorage.getItem(PRODUCTS_KEY));
    if (saved && saved.length > 0) {
      return saved;
    }
  } catch (error) {
    localStorage.removeItem(PRODUCTS_KEY); // ignore a corrupted cache and refetch
  }

  const response = await fetch(API_URL);
  if (!response.ok) {
    throw new Error(`Server responded with ${response.status}`);
  }
  const json = await response.json();
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(json.products));
  return json.products;
}

/* ---------- view switching ---------- */

/** Display one view container and hide the others. */
function showView(name) {
  for (let view of VIEWS) {
    const section = document.querySelector(`#${view}`);
    section.hidden = (view !== name);
  }
  if (name === 'cart') {
    renderCart();
  }
}

/* ---------- cart logic ---------- */

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  let totalQty = 0;
  for (let item of cart) {
    totalQty += item.qty;
  }
  document.querySelector('#cart-count').textContent = totalQty;
}

function addToCart(id, qty) {
  const existing = cart.find(item => item.id === id);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({ id: id, qty: qty });
  }
  saveCart();
  showToast(`Added ${qty} × ${findProduct(id).title} to cart`);
}

function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  saveCart();
  renderCart();
}

/** Compute merchandise, shipping, tax and total for the current cart and selections. */
function calculateTotals() {
  const method = document.querySelector('#ship-method').value;
  const dest = document.querySelector('#ship-dest').value;

  let merchandise = 0;
  for (let item of cart) {
    const p = findProduct(item.id);
    merchandise += p.price * item.qty;
  }

  let shipping = SHIPPING_RATES[method][dest];
  if (merchandise > FREE_SHIPPING_OVER || cart.length === 0) {
    shipping = 0;
  }
  const tax = (dest === 'CA') ? merchandise * TAX_RATE : 0;

  return {
    merchandise: merchandise,
    shipping: shipping,
    tax: tax,
    total: merchandise + shipping + tax
  };
}

function renderCartSummary() {
  const totals = calculateTotals();
  document.querySelector('#sum-merch').textContent = money(totals.merchandise);
  document.querySelector('#sum-ship').textContent = money(totals.shipping);
  document.querySelector('#sum-tax').textContent = money(totals.tax);
  document.querySelector('#sum-total').textContent = money(totals.total);
}

function renderCart() {
  const container = document.querySelector('#cart-items');
  const isEmpty = (cart.length === 0);
  container.replaceChildren();

  if (isEmpty) {
    container.innerHTML = '<p class="empty-msg">Your shopping cart is empty.</p>';
  } else {
    for (let item of cart) {
      const p = findProduct(item.id);
      const row = document.createElement('div');
      row.classList.add('cart-row');
      row.innerHTML = `
        <div class="cart-item">
          <button type="button" class="remove-btn" data-remove="${p.id}" aria-label="Remove ${p.title}">−</button>
          <img src="${p.thumbnail}" alt="${p.title}">
          <span>${p.title}</span>
        </div>
        <span>${money(p.price)}</span>
        <span>${item.qty}</span>
        <span>${money(p.price * item.qty)}</span>`;
      container.appendChild(row);
    }
  }

  // an empty cart disables the shipping options and the checkout button
  const controls = document.querySelectorAll('#ship-method, #ship-dest, #checkout');
  for (let el of controls) {
    el.disabled = isEmpty;
  }
  renderCartSummary();
}

function checkout() {
  cart = [];
  saveCart();
  showToast('Thank you! Your order has been placed.');
  showView('home');
}

/* ---------- product cards, home ---------- */

function cardHTML(p) {
  return `
    <article class="card">
      <img class="thumb" src="${p.thumbnail}" alt="${p.title}" data-product="${p.id}">
      <div class="info">
        <div>
          <a href="#" class="title" data-product="${p.id}">${p.title}</a>
          <div class="price">${money(p.price)}</div>
        </div>
        <button class="add-btn" type="button" data-add="${p.id}" aria-label="Add ${p.title} to cart">+</button>
      </div>
    </article>`;
}

/** Feature the four highest-rated products on the home view. */
function renderHome() {
  const copy = products.map(p => p);
  copy.sort((a, b) => b.rating - a.rating);

  let html = '';
  for (let i = 0; i < 4 && i < copy.length; i++) {
    html += cardHTML(copy[i]);
  }
  document.querySelector('#featured').innerHTML = html;
}

/* ---------- browse: filters, sort, results ---------- */

/** Build the category and rating checkbox lists once. */
function buildFilters() {
  const categories = [];
  for (let p of products) {
    if (!categories.includes(p.category)) {
      categories.push(p.category);
    }
  }
  categories.sort();

  let catHTML = '';
  for (let cat of categories) {
    catHTML += `<label><input type="checkbox" value="${cat}"> ${cat}</label>`;
  }
  document.querySelector('#category-list').innerHTML = catHTML;

  let ratingHTML = '';
  for (let n = 1; n <= 5; n++) {
    ratingHTML += `<label><input type="checkbox" value="${n}"> <span class="stars">${stars(n)}</span></label>`;
  }
  document.querySelector('#rating-list').innerHTML = ratingHTML;
}

/** Read the filter controls and return the products that match all active filters. */
function getFilteredProducts() {
  const name = document.querySelector('#filter-name').value.trim().toLowerCase();

  const cats = [];
  const checkedCatBoxes = document.querySelectorAll('#category-list input:checked');
  for (let box of checkedCatBoxes) {
    cats.push(box.value);
  }

  const ratings = [];
  const checkedRatingBoxes = document.querySelectorAll('#rating-list input:checked');
  for (let box of checkedRatingBoxes) {
    ratings.push(Number(box.value));
  }

  const under = parseFloat(document.querySelector('#price-under').value);
  const over = parseFloat(document.querySelector('#price-over').value);

  return products.filter(p =>
    p.title.toLowerCase().includes(name) &&
    (cats.length === 0 || cats.includes(p.category)) &&
    (ratings.length === 0 || ratings.includes(Math.round(p.rating))) &&
    (isNaN(under) || p.price < under) &&
    (isNaN(over) || p.price > over)
  );
}

function sortProducts(list) {
  const key = document.querySelector('#sort').value;
  return list.sort((a, b) => {
    if (key === 'price') {
      return a.price - b.price;
    }
    if (a[key] < b[key]) return -1;
    if (a[key] > b[key]) return 1;
    return 0;
  });
}

/** Bold the label of every checked filter so selections are visible. */
function markSelectedFilters() {
  const labels = document.querySelectorAll('#filter label');
  for (let label of labels) {
    const box = label.querySelector('input[type=checkbox]');
    if (box) {
      if (box.checked) {
        label.classList.add('selected');
      } else {
        label.classList.remove('selected');
      }
    }
  }
}

function renderResults() {
  const list = sortProducts(getFilteredProducts());
  document.querySelector('#result-count').textContent = list.length;

  const grid = document.querySelector('#result-grid');
  if (list.length > 0) {
    let html = '';
    for (let p of list) {
      html += cardHTML(p);
    }
    grid.innerHTML = html;
  } else {
    grid.innerHTML = '<p class="no-match">No products match your filters.</p>';
  }
  markSelectedFilters();
}

function clearFilters() {
  const textInputs = document.querySelectorAll('#filter input[type="text"], #filter input[type="number"]');
  for (let input of textInputs) {
    input.value = '';
  }
  const checkboxes = document.querySelectorAll('#filter input[type="checkbox"]');
  for (let box of checkboxes) {
    box.checked = false;
  }
  renderResults();
}

/* ---------- single product ---------- */

function specificationsHTML(p) {
  return `<ul>
    <li><strong>Weight:</strong> ${p.weight} kg</li>
    <li><strong>Dimensions:</strong> ${p.dimensions.width} ${p.dimensions.height} ${p.dimensions.depth} cm</li>
    <li><strong>Warranty:</strong> ${p.warrantyInformation}</li>
    <li><strong>Shipping:</strong> ${p.shippingInformation}</li>
    <li><strong>Return policy:</strong> ${p.returnPolicy}</li>
  </ul>`;
}

function reviewsHTML(p) {
  let html = '';
  for (let r of p.reviews) {
    html += `
      <div class="review">
        <span class="stars">${stars(r.rating)}</span> <strong>${r.reviewerName}</strong>
        <small>${r.date}</small>
        <p>${r.comment}</p>
      </div>`;
  }
  return html;
}

function showProduct(id) {
  const p = findProduct(id);
  const inStock = p.stock > 0;

  let tagsHTML = '';
  for (let t of p.tags) {
    tagsHTML += `<span class="pill">${t}</span>`;
  }

  document.querySelector('#single-product').innerHTML = `
    <nav class="breadcrumb">
      <a href="#" data-view="home">Home</a> &gt;
      <a href="#" data-view="browse">${p.category}</a> &gt; <strong>${p.title}</strong>
    </nav>
    <div class="product-top">
      <img src="${p.images[0]}" alt="${p.title}">
      <div>
        <h1>${p.title}</h1>
        <p><strong>${money(p.price)}</strong></p>
        <p>SKU: ${p.sku} &nbsp; <span class="stars">${stars(p.rating)}</span> (${p.rating})</p>
        <div class="pills">${tagsHTML}</div>
        <p class="${inStock ? 'in-stock' : 'out-stock'}">${inStock ? `In stock (${p.stock} available)` : 'Out of stock'}</p>
        <p>${p.description}</p>
        <div class="buy-box">
          <label>Quantity <input type="number" id="qty" min="1" value="1"></label>
          <button type="button" class="btn" data-action="add-detail" data-id="${p.id}" ${inStock ? '' : 'disabled'}>+ Add to Cart</button>
        </div>
      </div>
    </div>
    <div class="tabs">
      <button type="button" class="tab active" data-tab="specs">Specifications</button>
      <button type="button" class="tab" data-tab="reviews">Reviews</button>
    </div>
    <div class="tab-panel" id="tab-specs">${specificationsHTML(p)}</div>
    <div class="tab-panel" id="tab-reviews" hidden>${reviewsHTML(p)}</div>`;
  showView('single-product');
}

/** Switch between the Specifications and Reviews tabs. */
function switchTab(name) {
  const tabs = document.querySelectorAll('.tab');
  for (let tab of tabs) {
    tab.classList.toggle('active', tab.dataset.tab === name);
  }
  document.querySelector('#tab-specs').hidden = (name !== 'specs');
  document.querySelector('#tab-reviews').hidden = (name !== 'reviews');
}

/* ---------- routing & start-up ---------- */

document.addEventListener('DOMContentLoaded', async () => {
  const about = document.querySelector('#about');

  document.addEventListener('click', e => {
    let target = e.target;

    // Handle cases where a child element inside a link/button is clicked
    if (target.parentNode && target.parentNode.dataset &&
       (target.parentNode.dataset.view || target.parentNode.dataset.product ||
        target.parentNode.dataset.add || target.parentNode.dataset.remove ||
        target.parentNode.dataset.tab || target.parentNode.dataset.action)) {
      target = target.parentNode;
    }

    if (target.dataset.view) {
      e.preventDefault();
      showView(target.dataset.view);
      if (target.dataset.view === 'browse') {
        renderResults();
      }
    } else if (target.dataset.product) {
      e.preventDefault();
      showProduct(Number(target.dataset.product));
    } else if (target.dataset.add) {
      e.preventDefault();
      addToCart(Number(target.dataset.add), 1);
    } else if (target.dataset.remove) {
      e.preventDefault();
      removeFromCart(Number(target.dataset.remove));
    } else if (target.dataset.tab) {
      e.preventDefault();
      switchTab(target.dataset.tab);
    } else if (target.dataset.action) {
      e.preventDefault();
      const action = target.dataset.action;
      if (action === 'open-about') {
        about.showModal();
      } else if (action === 'close-about') {
        about.close();
      } else if (action === 'clear-filters') {
        clearFilters();
      } else if (action === 'checkout') {
        checkout();
      } else if (action === 'add-detail') {
        const qtyInput = parseInt(document.querySelector('#qty').value);
        const qty = (qtyInput && qtyInput >= 1) ? qtyInput : 1;
        addToCart(Number(target.dataset.id), qty);
      }
    }
  });

  document.querySelector('#filter').addEventListener('input', renderResults);
  document.querySelector('#sort').addEventListener('change', renderResults);
  document.querySelector('#ship-method').addEventListener('change', renderCartSummary);
  document.querySelector('#ship-dest').addEventListener('change', renderCartSummary);

  // Load initial data
  try {
    products = await loadProducts();
  } catch (error) {
    console.error(error);
    document.querySelector('#home').innerHTML = `<p>Sorry, the products could not be loaded (${error.message}).</p>`;
    return;
  }

  buildFilters();
  renderHome();
  saveCart();       // refreshes the header badge from the saved cart
  showView('home'); // Home is the first view displayed
});