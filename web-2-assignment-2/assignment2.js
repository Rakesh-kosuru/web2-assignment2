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

// Lab 10, Exercise 10.11: localStorage.getItem() and JSON.parse()
let products = [];
let cart = JSON.parse(localStorage.getItem(CART_KEY)) || [];

/* ---------- small helpers ---------- */

function money(amount) {
  return '$' + amount.toFixed(2);
}

// Lab 10, Exercise 10.1: Array.find()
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

// Lab 9a, Exercise 9a.3: while (list.firstChild) with removeChild()
function clearElement(el) {
  while (el.firstChild) {
    el.removeChild(el.firstChild);
  }
}

// Lab 9a, Exercise 9a.2 & 9a.3: document.createElement() and textContent
function makeElement(tag, className, text) {
  const el = document.createElement(tag);
  if (className) {
    el.className = className;
  }
  if (text !== undefined && text !== null) {
    el.textContent = text;
  }
  return el;
}

// Lab 9a, Exercise 9a.3 & 9a.4 / Lab 10, Exercise 10.7: appendChild() and setTimeout()
function showToast(message) {
  const toastArea = document.querySelector('#toast-area');
  clearElement(toastArea);

  const toast = makeElement('div', 'toast', message);
  toastArea.appendChild(toast);

  setTimeout(() => {
    clearElement(toastArea);
  }, 2500);
}

/* ---------- data loading ---------- */

// Lab 10, Exercise 10.10 & 10.11: async/await, fetch(), try...catch, and localStorage
async function loadProducts() {
  try {
    const saved = JSON.parse(localStorage.getItem(PRODUCTS_KEY));
    if (saved && saved.length > 0) {
      return saved;
    }
  } catch (error) {
    localStorage.removeItem(PRODUCTS_KEY); // Lab 10, Exercise 10.11: localStorage.removeItem()
  }

  const response = await fetch(API_URL); // Lab 10, Exercise 10.4 & 10.10: fetch() and response.ok
  if (!response.ok) {
    throw new Error(`Server responded with ${response.status}`);
  }
  const json = await response.json();
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(json.products)); // Lab 10, Exercise 10.11: localStorage.setItem()
  return json.products;
}

/* ---------- view switching ---------- */

// Lab 9a, Exercise 9a.2 & 9a.10: for...of loop, querySelector(), and style.display
function showView(name) {
  for (let view of VIEWS) {
    const section = document.querySelector(`#${view}`);
    if (section) {
      if (view === name) {
        section.hidden = false;
        section.style.display = ''; // restores CSS grid/flex/block from stylesheet
      } else {
        section.hidden = true;
        section.style.display = 'none';
      }
    }
  }
  if (name === 'cart') {
    renderCart();
  }
}

/* ---------- cart logic ---------- */

// Lab 10, Exercise 10.11: localStorage.setItem() and JSON.stringify()
function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  let totalQty = 0;
  for (let item of cart) {
    totalQty += item.qty;
  }
  document.querySelector('#cart-count').textContent = totalQty;
}

// Lab 10, Exercise 10.1 & 10.11: Array.find() and Array.push()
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

// Lab 10, Exercise 10.1: Array.filter()
function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  saveCart();
  renderCart();
}

// Lab 9a, Exercise 9a.7: reading form input values and updating calculations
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

// Lab 9a, Exercise 9a.7: updating textContent with .toFixed(2)
function renderCartSummary() {
  const totals = calculateTotals();
  document.querySelector('#sum-merch').textContent = money(totals.merchandise);
  document.querySelector('#sum-ship').textContent = money(totals.shipping);
  document.querySelector('#sum-tax').textContent = money(totals.tax);
  document.querySelector('#sum-total').textContent = money(totals.total);
}

// Lab 9a, Exercise 9a.3 & 9a.8: createElement(), setAttribute(), dataset, and appendChild()
function renderCart() {
  const container = document.querySelector('#cart-items');
  const isEmpty = (cart.length === 0);
  clearElement(container);

  if (isEmpty) {
    const emptyMsg = makeElement('p', 'empty-msg', 'Your shopping cart is empty.');
    container.appendChild(emptyMsg);
  } else {
    for (let item of cart) {
      const p = findProduct(item.id);
      const row = makeElement('div', 'cart-row');

      const itemCol = makeElement('div', 'cart-item');

      const removeBtn = makeElement('button', 'remove-btn', '−');
      removeBtn.setAttribute('type', 'button');
      removeBtn.setAttribute('aria-label', `Remove ${p.title}`);
      removeBtn.dataset.remove = p.id;

      const img = makeElement('img');
      img.setAttribute('src', p.thumbnail);
      img.setAttribute('alt', p.title);

      const titleSpan = makeElement('span', null, p.title);

      itemCol.appendChild(removeBtn);
      itemCol.appendChild(img);
      itemCol.appendChild(titleSpan);

      const priceSpan = makeElement('span', null, money(p.price));
      const qtySpan = makeElement('span', null, item.qty);
      const subtotalSpan = makeElement('span', null, money(p.price * item.qty));

      row.appendChild(itemCol);
      row.appendChild(priceSpan);
      row.appendChild(qtySpan);
      row.appendChild(subtotalSpan);

      container.appendChild(row);
    }
  }

  // Lab 9a, Exercise 9a.2: querySelectorAll() with for...of loop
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

// Lab 9a, Exercise 9a.3 & 9a.8: building DOM card hierarchy with setAttribute() and dataset
function createCardElement(p) {
  const article = makeElement('article', 'card');

  const img = makeElement('img', 'thumb');
  img.setAttribute('src', p.thumbnail);
  img.setAttribute('alt', p.title);
  img.dataset.product = p.id;

  const info = makeElement('div', 'info');
  const textWrapper = makeElement('div');

  const titleLink = makeElement('a', 'title', p.title);
  titleLink.setAttribute('href', '#');
  titleLink.dataset.product = p.id;

  const priceDiv = makeElement('div', 'price', money(p.price));

  textWrapper.appendChild(titleLink);
  textWrapper.appendChild(priceDiv);

  const addBtn = makeElement('button', 'add-btn', '+');
  addBtn.setAttribute('type', 'button');
  addBtn.setAttribute('aria-label', `Add ${p.title} to cart`);
  addBtn.dataset.add = p.id;

  info.appendChild(textWrapper);
  info.appendChild(addBtn);

  article.appendChild(img);
  article.appendChild(info);

  return article;
}

// Lab 10, Exercise 10.1: Array.map() and Array.sort() with compare function
function renderHome() {
  const copy = products.map(p => p);
  copy.sort((a, b) => {
    if (b.rating < a.rating) return -1;
    if (b.rating > a.rating) return 1;
    return 0;
  });

  const featuredContainer = document.querySelector('#featured');
  clearElement(featuredContainer);

  for (let i = 0; i < 4 && i < copy.length; i++) {
    featuredContainer.appendChild(createCardElement(copy[i]));
  }
}

/* ---------- browse: filters, sort, results ---------- */

// Lab 9a, Exercise 9a.8 & Lab 10, Exercise 10.1: Array.sort(), createElement(), and createTextNode()
function buildFilters() {
  const categories = [];
  for (let p of products) {
    if (!categories.includes(p.category)) {
      categories.push(p.category);
    }
  }
  categories.sort();

  const categoryList = document.querySelector('#category-list');
  clearElement(categoryList);

  for (let cat of categories) {
    const label = makeElement('label');
    const checkbox = makeElement('input');
    checkbox.setAttribute('type', 'checkbox');
    checkbox.setAttribute('value', cat);

    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(` ${cat}`));
    categoryList.appendChild(label);
  }

  const ratingList = document.querySelector('#rating-list');
  clearElement(ratingList);

  for (let n = 1; n <= 5; n++) {
    const label = makeElement('label');
    const checkbox = makeElement('input');
    checkbox.setAttribute('type', 'checkbox');
    checkbox.setAttribute('value', n);

    const starSpan = makeElement('span', 'stars', stars(n));

    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(' '));
    label.appendChild(starSpan);
    ratingList.appendChild(label);
  }
}

// Lab 9a, Exercise 9a.2 & Lab 10, Exercise 10.1: querySelectorAll() and Array.filter()
function getFilteredProducts() {
  const name = document.querySelector('#filter-name').value.toLowerCase();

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

// Lab 10, Exercise 10.1: Array.sort() with compare function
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

// Lab 9a, Exercise 9a.4: classList.add() and classList.remove()
function markSelectedFilters() {
  const labels = document.querySelectorAll('#filter label');
  for (let label of labels) {
    const box = label.querySelector('input[type="checkbox"]');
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
  clearElement(grid);

  if (list.length > 0) {
    for (let p of list) {
      grid.appendChild(createCardElement(p));
    }
  } else {
    const noMatch = makeElement('p', 'no-match', 'No products match your filters.');
    grid.appendChild(noMatch);
  }
  markSelectedFilters();
}

// Lab 9a, Test Your Knowledge #4: resetting input values to ""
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

// Lab 9a, Exercise 9a.3 & 9a.8: createElement(), createTextNode(), and appendChild()
function createSpecificationsElement(p) {
  const ul = makeElement('ul');

  const specs = [
    { label: 'Weight:', value: ` ${p.weight} kg` },
    { label: 'Dimensions:', value: ` ${p.dimensions.width} × ${p.dimensions.height} × ${p.dimensions.depth} cm` },
    { label: 'Warranty:', value: ` ${p.warrantyInformation}` },
    { label: 'Shipping:', value: ` ${p.shippingInformation}` },
    { label: 'Return policy:', value: ` ${p.returnPolicy}` }
  ];

  for (let item of specs) {
    const li = makeElement('li');
    const strong = makeElement('strong', null, item.label);
    li.appendChild(strong);
    li.appendChild(document.createTextNode(item.value));
    ul.appendChild(li);
  }

  return ul;
}

// Lab 9a, Exercise 9a.3 & 9a.8: building review DOM nodes
function createReviewsElement(p) {
  const wrapper = makeElement('div');

  for (let r of p.reviews) {
    const reviewDiv = makeElement('div', 'review');

    const starSpan = makeElement('span', 'stars', stars(r.rating));
    const nameStrong = makeElement('strong', null, r.reviewerName);
    const dateSmall = makeElement('small', null, r.date);
    const commentP = makeElement('p', null, r.comment);

    reviewDiv.appendChild(starSpan);
    reviewDiv.appendChild(document.createTextNode(' '));
    reviewDiv.appendChild(nameStrong);
    reviewDiv.appendChild(document.createTextNode(' '));
    reviewDiv.appendChild(dateSmall);
    reviewDiv.appendChild(commentP);

    wrapper.appendChild(reviewDiv);
  }

  return wrapper;
}

// Lab 9a, Exercise 9a.3 & 9a.8: constructing single-product view via DOM methods
function showProduct(id) {
  const p = findProduct(id);
  const inStock = p.stock > 0;
  const container = document.querySelector('#single-product');
  clearElement(container);

  // Breadcrumb
  const nav = makeElement('nav', 'breadcrumb');
  const homeLink = makeElement('a', null, 'Home');
  homeLink.setAttribute('href', '#');
  homeLink.dataset.view = 'home';

  const catLink = makeElement('a', null, p.category);
  catLink.setAttribute('href', '#');
  catLink.dataset.view = 'browse';

  const currentStrong = makeElement('strong', null, p.title);

  nav.appendChild(homeLink);
  nav.appendChild(document.createTextNode(' > '));
  nav.appendChild(catLink);
  nav.appendChild(document.createTextNode(' > '));
  nav.appendChild(currentStrong);

  // Product Top Section
  const productTop = makeElement('div', 'product-top');
  const img = makeElement('img');
  img.setAttribute('src', p.images[0]);
  img.setAttribute('alt', p.title);

  const detailsDiv = makeElement('div');
  const titleH1 = makeElement('h1', null, p.title);

  const priceP = makeElement('p');
  priceP.appendChild(makeElement('strong', null, money(p.price)));

  const skuP = makeElement('p');
  skuP.appendChild(document.createTextNode(`SKU: ${p.sku} \u00A0 `));
  skuP.appendChild(makeElement('span', 'stars', stars(p.rating)));
  skuP.appendChild(document.createTextNode(` (${p.rating})`));

  const pillsDiv = makeElement('div', 'pills');
  for (let t of p.tags) {
    pillsDiv.appendChild(makeElement('span', 'pill', t));
  }

  const stockP = makeElement(
    'p',
    inStock ? 'in-stock' : 'out-stock',
    inStock ? `In stock (${p.stock} available)` : 'Out of stock'
  );

  const descP = makeElement('p', null, p.description);

  // Buy Box
  const buyBox = makeElement('div', 'buy-box');
  const qtyLabel = makeElement('label', null, 'Quantity ');
  const qtyInput = makeElement('input');
  qtyInput.setAttribute('type', 'number');
  qtyInput.setAttribute('id', 'qty');
  qtyInput.setAttribute('min', '1');
  qtyInput.setAttribute('value', '1');
  qtyLabel.appendChild(qtyInput);

  const addDetailBtn = makeElement('button', 'btn', '+ Add to Cart');
  addDetailBtn.setAttribute('type', 'button');
  addDetailBtn.dataset.action = 'add-detail';
  addDetailBtn.dataset.id = p.id;
  if (!inStock) {
    addDetailBtn.disabled = true;
  }

  buyBox.appendChild(qtyLabel);
  buyBox.appendChild(addDetailBtn);

  detailsDiv.appendChild(titleH1);
  detailsDiv.appendChild(priceP);
  detailsDiv.appendChild(skuP);
  detailsDiv.appendChild(pillsDiv);
  detailsDiv.appendChild(stockP);
  detailsDiv.appendChild(descP);
  detailsDiv.appendChild(buyBox);

  productTop.appendChild(img);
  productTop.appendChild(detailsDiv);

  // Tabs
  const tabsDiv = makeElement('div', 'tabs');
  const specsTabBtn = makeElement('button', 'tab active', 'Specifications');
  specsTabBtn.setAttribute('type', 'button');
  specsTabBtn.dataset.tab = 'specs';

  const reviewsTabBtn = makeElement('button', 'tab', 'Reviews');
  reviewsTabBtn.setAttribute('type', 'button');
  reviewsTabBtn.dataset.tab = 'reviews';

  tabsDiv.appendChild(specsTabBtn);
  tabsDiv.appendChild(reviewsTabBtn);

  // Tab Panels
  const specsPanel = makeElement('div', 'tab-panel');
  specsPanel.setAttribute('id', 'tab-specs');
  specsPanel.appendChild(createSpecificationsElement(p));

  const reviewsPanel = makeElement('div', 'tab-panel');
  reviewsPanel.setAttribute('id', 'tab-reviews');
  reviewsPanel.style.display = 'none';
  reviewsPanel.appendChild(createReviewsElement(p));

  container.appendChild(nav);
  container.appendChild(productTop);
  container.appendChild(tabsDiv);
  container.appendChild(specsPanel);
  container.appendChild(reviewsPanel);

  showView('single-product');
}

// Lab 9a, Exercise 9a.4 & 9a.10: classList.add()/remove() and style.display
function switchTab(name) {
  const tabs = document.querySelectorAll('.tab');
  for (let tab of tabs) {
    if (tab.dataset.tab === name) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  }
  if (name === 'specs') {
    document.querySelector('#tab-specs').style.display = 'block';
    document.querySelector('#tab-reviews').style.display = 'none';
  } else {
    document.querySelector('#tab-specs').style.display = 'none';
    document.querySelector('#tab-reviews').style.display = 'block';
  }
}

/* ---------- routing & start-up ---------- */

// Lab 9a, Exercise 9a.6 & Lab 10, Exercise 10.10: DOMContentLoaded with async handler
document.addEventListener('DOMContentLoaded', async () => {
  const about = document.querySelector('#about');

  // Lab 9a, Exercise 9a.10 & Lab 10, Exercise 10.7: Event delegation using e.target and dataset
  document.addEventListener('click', e => {
    let target = e.target;

    // Lab 9a, Exercise 9a.8: checking parentNode.dataset when clicking nested child elements
    if (target.parentNode && target.parentNode.dataset &&
       (target.parentNode.dataset.view || target.parentNode.dataset.product ||
        target.parentNode.dataset.add || target.parentNode.dataset.remove ||
        target.parentNode.dataset.tab || target.parentNode.dataset.action)) {
      target = target.parentNode;
    }

    if (target.dataset.view) {
      e.preventDefault(); // Lab 9a, Exercise 9a.13: e.preventDefault()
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

  // Lab 9a, Exercise 9a.7 & 9a.11: 'input' and 'change' event listeners
  document.querySelector('#filter').addEventListener('input', renderResults);
  document.querySelector('#sort').addEventListener('change', renderResults);
  document.querySelector('#ship-method').addEventListener('change', renderCartSummary);
  document.querySelector('#ship-dest').addEventListener('change', renderCartSummary);

  // Lab 10, Exercise 10.10: try...catch around async/await data load
  try {
    products = await loadProducts();
  } catch (error) {
    console.error(error);
    const homeSection = document.querySelector('#home');
    clearElement(homeSection);
    homeSection.appendChild(makeElement('p', null, `Sorry, the products could not be loaded (${error.message}).`));
    return;
  }

  buildFilters();
  renderHome();
  saveCart();       // refreshes the header badge from the saved cart
  showView('home'); // Home is the first view displayed
});
