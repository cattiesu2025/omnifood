// API Base URL
const API_URL = 'http://localhost:3001/api/v1';

// Check authentication on page load
async function checkAuth() {
  try {
    const response = await fetch(`${API_URL}/auth/me`, {
      credentials: 'include',
    });

    if (!response.ok) {
      // Not authenticated, redirect to login
      window.location.href = '../login.html';
      return null;
    }

    const data = await response.json();
    return data.user;
  } catch (error) {
    console.error('Auth check error:', error);
    window.location.href = '../login.html';
    return null;
  }
}

// Logout function
async function logout() {
  try {
    await fetch(`${API_URL}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });
  } catch (error) {
    console.error('Logout error:', error);
  }

  localStorage.removeItem('user');
  window.location.href = '../login.html';
}

// Setup logout buttons
function setupLogoutButtons() {
  const logoutBtn = document.getElementById('logout-btn');
  const sidebarLogout = document.getElementById('sidebar-logout');

  if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      logout();
    });
  }

  if (sidebarLogout) {
    sidebarLogout.addEventListener('click', (e) => {
      e.preventDefault();
      logout();
    });
  }
}

// Format date for display
function formatDate(dateString) {
  const options = { weekday: 'short', month: 'short', day: 'numeric' };
  return new Date(dateString).toLocaleDateString('en-US', options);
}

// Format currency
function formatCurrency(cents) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100);
}

// =====================
// Orders Page
// =====================

// Week navigation state
let currentWeekOffset = 0;
const MAX_WEEKS_AHEAD = 4;
let userSubscription = null;

async function initOrders(user) {
  // Load subscription to get mealsPerDay
  await loadUserSubscription();
  // Populate header with user and subscription info
  populateAccountHeader(user, userSubscription);
  // Initialize week view
  await loadWeekMeals();
  setupWeekNavigation();
  // Load order history
  await loadOrderHistory();
}

function populateAccountHeader(user, subscription) {
  const userNameEl = document.getElementById('user-name');
  const userPlanEl = document.getElementById('user-plan');
  const userPlanExpiresEl = document.getElementById('user-plan-expires-days');

  // Set user name
  if (userNameEl && user) {
    userNameEl.textContent = user.firstName || user.email?.split('@')[0] || 'User';
  }

  // Set plan info
  if (userPlanEl && subscription) {
    const planName = subscription.plan.charAt(0).toUpperCase() + subscription.plan.slice(1);
    userPlanEl.textContent = `${planName} Plan`;
  } else if (userPlanEl) {
    userPlanEl.textContent = 'No active plan';
  }

  // Set expiration days
  if (userPlanExpiresEl && subscription?.currentPeriodEnd) {
    const daysUntilExpiry = calculateDaysUntil(subscription.currentPeriodEnd);
    if (daysUntilExpiry > 0) {
      userPlanExpiresEl.textContent = `${daysUntilExpiry} day${daysUntilExpiry === 1 ? '' : 's'}`;
    } else {
      userPlanExpiresEl.textContent = 'today';
    }
  } else if (userPlanExpiresEl) {
    // Hide the expiration text if no subscription
    userPlanExpiresEl.parentElement.style.display = 'none';
  }
}

function calculateDaysUntil(dateString) {
  const targetDate = new Date(dateString);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  targetDate.setHours(0, 0, 0, 0);
  const diffTime = targetDate - today;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

async function loadUserSubscription() {
  try {
    const response = await fetch(`${API_URL}/subscriptions/current`, {
      credentials: 'include',
    });
    if (response.ok) {
      const data = await response.json();
      userSubscription = data.subscription;
    }
  } catch (error) {
    console.error('Error loading subscription:', error);
  }
}

function getWeekDates(weekOffset = 0) {
  const today = new Date();
  const startOfWeek = new Date(today);
  // Start from Monday of current week
  const dayOfWeek = today.getDay();
  const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; // Adjust for Monday start
  startOfWeek.setDate(today.getDate() + diff + (weekOffset * 7));
  startOfWeek.setHours(0, 0, 0, 0);

  const dates = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(startOfWeek);
    date.setDate(startOfWeek.getDate() + i);
    dates.push(date);
  }
  return dates;
}

function formatWeekRange(dates) {
  const start = dates[0];
  const end = dates[6];
  const options = { month: 'short', day: 'numeric' };
  const startStr = start.toLocaleDateString('en-US', options);
  const endStr = end.toLocaleDateString('en-US', { ...options, year: 'numeric' });
  return `${startStr} - ${endStr}`;
}

function getWeekLabel(weekOffset) {
  if (weekOffset === 0) return 'This Week';
  if (weekOffset === 1) return 'Next Week';
  return `${weekOffset} Weeks Ahead`;
}

function setupWeekNavigation() {
  const prevBtn = document.getElementById('prev-week');
  const nextBtn = document.getElementById('next-week');

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (currentWeekOffset > 0) {
        currentWeekOffset--;
        loadWeekMeals();
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (currentWeekOffset < MAX_WEEKS_AHEAD) {
        currentWeekOffset++;
        loadWeekMeals();
      }
    });
  }
}

function updateWeekNavButtons() {
  const prevBtn = document.getElementById('prev-week');
  const nextBtn = document.getElementById('next-week');

  if (prevBtn) prevBtn.disabled = currentWeekOffset <= 0;
  if (nextBtn) nextBtn.disabled = currentWeekOffset >= MAX_WEEKS_AHEAD;
}

async function loadWeekMeals() {
  const container = document.getElementById('week-meals');
  const weekRangeEl = document.getElementById('week-range');
  const weekLabelEl = document.getElementById('week-label');

  if (!container) return;

  // Update navigation state
  updateWeekNavButtons();

  // Get dates for current week
  const weekDates = getWeekDates(currentWeekOffset);

  // Update header
  if (weekRangeEl) weekRangeEl.textContent = formatWeekRange(weekDates);
  if (weekLabelEl) weekLabelEl.textContent = getWeekLabel(currentWeekOffset);

  // Show loading
  container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

  try {
    // Fetch orders for the date range (use local dates)
    const startDate = toLocalDateStr(weekDates[0]);
    const endDate = toLocalDateStr(weekDates[6]);

    const response = await fetch(
      `${API_URL}/orders?startDate=${startDate}&endDate=${endDate}`,
      { credentials: 'include' }
    );

    let orders = [];
    if (response.ok) {
      const data = await response.json();
      orders = data.orders || [];
    }

    // Render week grid
    container.innerHTML = renderWeekGrid(weekDates, orders);

  } catch (error) {
    console.error('Error loading week meals:', error);
    container.innerHTML = '<p class="error-message">Failed to load meals</p>';
  }
}

// Helper to format date as YYYY-MM-DD in local timezone
function toLocalDateStr(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function renderWeekGrid(dates, orders) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const mealsPerDay = userSubscription ? Math.ceil(userSubscription.mealsPerWeek / 7) : 1;

  const dayCards = dates.map(date => {
    const dateStr = toLocalDateStr(date);
    const isToday = date.getTime() === today.getTime();
    const isPast = date < today;

    // Find order for this date (compare using local dates)
    const order = orders.find(o => {
      const orderDate = new Date(o.deliveryDate);
      return toLocalDateStr(orderDate) === dateStr;
    });

    // Can edit if not today or past
    const canEdit = !isPast && !isToday;

    const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
    const dayDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    // Render meal slots
    let mealSlots = '';
    if (order && order.items && order.items.length > 0) {
      mealSlots = order.items.map(item => `
        <div class="day-meal-slot clickable" onclick="viewOrderDetails('${order.id}')">
          <img src="${item.meal?.imageUrl || '../img/meals/default.jpg'}" alt="${item.meal?.name || 'Meal'}">
          <span class="meal-name">${item.meal?.name || 'Meal'}</span>
        </div>
      `).join('');
    } else if (!isPast && userSubscription) {
      // Show empty slots for days without orders
      for (let i = 0; i < mealsPerDay; i++) {
        mealSlots += `
          <div class="day-meal-empty ${canEdit ? '' : 'disabled'}" onclick="${canEdit ? `selectMealsForDate('${dateStr}')` : ''}">
            <ion-icon name="add-outline"></ion-icon>
          </div>
        `;
      }
    }

    // Action button
    let actionBtn = '';
    if (order && canEdit) {
      actionBtn = `
        <div class="day-card-action">
          <button class="btn btn--small btn--outline" onclick="viewOrder('${order.id}')">Edit</button>
        </div>
      `;
    } else if (!order && !isPast && userSubscription && canEdit) {
      actionBtn = `
        <div class="day-card-action">
          <button class="btn btn--small btn--full" onclick="selectMealsForDate('${dateStr}')">Add Meals</button>
        </div>
      `;
    }

    return `
      <div class="day-card ${isPast ? 'past' : ''}">
        <div class="day-card-header ${isToday ? 'today' : ''}">
          <div class="day-name">${dayName}</div>
          <div class="day-date">${dayDate}</div>
        </div>
        <div class="day-card-body">
          ${mealSlots || '<div class="empty-day">No meals</div>'}
          ${actionBtn}
        </div>
      </div>
    `;
  }).join('');

  return `<div class="week-meals-grid">${dayCards}</div>`;
}

async function loadOrderHistory() {
  const container = document.getElementById('order-history');
  if (!container) return;

  try {
    const response = await fetch(`${API_URL}/orders`, {
      credentials: 'include',
    });

    if (!response.ok) {
      container.innerHTML = `
        <div class="empty-state">
          <ion-icon name="time-outline" class="empty-state-icon"></ion-icon>
          <h3 class="empty-state-title">No Past Orders</h3>
          <p class="empty-state-text">Your delivery history will appear here</p>
        </div>
      `;
      return;
    }

    const data = await response.json();
    const orders = data.orders || [];
    const pastOrders = orders.filter(o => o.status === 'delivered');

    if (pastOrders.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <ion-icon name="time-outline" class="empty-state-icon"></ion-icon>
          <h3 class="empty-state-title">No Past Orders</h3>
          <p class="empty-state-text">Your delivery history will appear here</p>
        </div>
      `;
      return;
    }

    // Render past orders list
    container.innerHTML = `
      <div class="orders-list">
        ${pastOrders.map(order => `
          <div class="order-card" onclick="viewOrderDetails('${order.id}')">
            <div class="order-card-header">
              <span class="order-date">${formatDate(order.deliveryDate)}</span>
              <span class="order-status ${order.status}">${order.status}</span>
            </div>
            <div class="order-card-body">
              <div class="order-meals-preview">
                ${order.items.slice(0, 3).map(item => `
                  <img src="${item.meal?.imageUrl || '../img/meals/default.jpg'}" alt="${item.meal?.name || 'Meal'}" class="order-meal-thumb">
                `).join('')}
                ${order.items.length > 3 ? `<span class="order-meals-more">+${order.items.length - 3}</span>` : ''}
              </div>
              <div class="order-summary">
                ${order.items.length} meal${order.items.length === 1 ? '' : 's'}
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  } catch (error) {
    console.error('Error loading order history:', error);
    container.innerHTML = '<p class="error-message">Failed to load order history</p>';
  }
}

// =====================
// Order View (read-only)
// =====================

async function viewOrderDetails(orderId) {
  const modal = document.getElementById('order-view-modal');
  const modalLoading = document.getElementById('view-modal-loading');
  const modalBody = document.getElementById('view-modal-body');
  const modalTitle = document.getElementById('view-modal-title');

  // Show modal with loading state
  modal.classList.add('active');
  modalLoading.style.display = 'flex';
  modalBody.style.display = 'none';

  try {
    const response = await fetch(`${API_URL}/orders/${orderId}`, {
      credentials: 'include',
    });

    if (!response.ok) throw new Error('Failed to load order');

    const data = await response.json();
    const order = data.order;

    // Update modal title
    modalTitle.textContent = `Order Details - ${formatDate(order.deliveryDate)}`;

    // Populate order info
    document.getElementById('view-delivery-date').textContent = formatDate(order.deliveryDate);

    const statusEl = document.getElementById('view-status');
    statusEl.textContent = order.status;
    statusEl.className = `order-status ${order.status}`;

    const addressEl = document.getElementById('view-address');
    if (order.address) {
      addressEl.textContent = `${order.address.street}, ${order.address.city}, ${order.address.state} ${order.address.zipCode}`;
    } else {
      addressEl.textContent = 'No address set';
    }

    // Populate meals list
    const mealsListEl = document.getElementById('view-meals-list');
    mealsListEl.innerHTML = order.items.map(item => `
      <div class="order-view-meal-item">
        <img src="${item.meal?.imageUrl || '../img/meals/default.jpg'}" alt="${item.meal?.name || 'Meal'}">
        <div class="order-view-meal-info">
          <div class="order-view-meal-name">${item.meal?.name || 'Meal'}</div>
          <div class="order-view-meal-meta">${item.meal?.category || ''} · ${item.meal?.calories || 0} cal</div>
        </div>
      </div>
    `).join('');

    // Setup close handler
    const closeBtn = document.getElementById('view-modal-close');
    closeBtn.onclick = () => modal.classList.remove('active');
    modal.onclick = (e) => {
      if (e.target === modal) modal.classList.remove('active');
    };

    // Show content
    modalLoading.style.display = 'none';
    modalBody.style.display = 'block';

  } catch (error) {
    console.error('Error loading order:', error);
    modalLoading.innerHTML = `<p class="error-message">${error.message}</p>`;
  }
}

// =====================
// Order Customization
// =====================

let currentOrderId = null;
let requiredMealCount = 0;
let selectedMeals = [];
let availableMeals = [];
let userAddresses = [];
let selectedAddressId = null;

async function viewOrder(orderId) {
  currentOrderId = orderId;
  selectedMeals = [];
  userAddresses = [];
  selectedAddressId = null;

  const modal = document.getElementById('order-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalLoading = document.getElementById('modal-loading');
  const modalBody = document.getElementById('modal-body');

  // Show modal with loading state
  modal.classList.add('active');
  modalLoading.style.display = 'flex';
  modalBody.style.display = 'none';

  try {
    // Fetch order details, available meals, and addresses in parallel
    const [orderRes, mealsRes, addressesRes] = await Promise.all([
      fetch(`${API_URL}/orders/${orderId}`, { credentials: 'include' }),
      fetch(`${API_URL}/meals`, { credentials: 'include' }),
      fetch(`${API_URL}/users/addresses`, { credentials: 'include' })
    ]);

    if (!orderRes.ok) throw new Error('Failed to load order');
    if (!mealsRes.ok) throw new Error('Failed to load meals');

    const orderData = await orderRes.json();
    const mealsData = await mealsRes.json();
    const addressesData = addressesRes.ok ? await addressesRes.json() : { addresses: [] };

    const order = orderData.order;
    availableMeals = (mealsData.meals || []).filter(m => m.isAvailable);
    userAddresses = addressesData.addresses || [];
    selectedAddressId = order.addressId || (userAddresses.find(a => a.isDefault)?.id) || (userAddresses[0]?.id) || null;

    // Set required meal count from current order items
    requiredMealCount = order.items?.length || 1;

    // Initialize selected meals from current order
    selectedMeals = order.items?.map(item => ({
      id: item.meal.id,
      name: item.meal.name,
      category: item.meal.category,
      calories: item.meal.calories,
      imageUrl: item.meal.imageUrl
    })) || [];

    // Update modal title
    modalTitle.textContent = `Customize Order - ${formatDate(order.deliveryDate)}`;

    // Render the modal content
    renderCustomizeModal();

    // Setup modal handlers
    setupCustomizeHandlers(order.canCustomize);

    // Show content
    modalLoading.style.display = 'none';
    modalBody.style.display = 'block';

  } catch (error) {
    console.error('Error loading order:', error);
    modalLoading.innerHTML = `<p class="error-message">${error.message}</p>`;
  }
}

function renderCustomizeModal() {
  const selectedContainer = document.getElementById('selected-meals');
  const availableContainer = document.getElementById('available-meals');
  const selectedCount = document.getElementById('selected-count');
  const requiredCount = document.getElementById('required-count');
  const addressContainer = document.getElementById('address-container');

  // Render address section
  if (userAddresses.length === 0) {
    addressContainer.innerHTML = `
      <div class="address-empty-state">
        <p>No delivery addresses found.</p>
        <a href="settings.html" class="btn btn--small btn--full">Add Address in Settings</a>
      </div>
    `;
  } else {
    addressContainer.innerHTML = `
      <select class="address-select" id="address-select" onchange="handleAddressChange(this.value)">
        ${userAddresses.map(addr => `
          <option value="${addr.id}" ${addr.id === selectedAddressId ? 'selected' : ''}>
            ${addr.street}, ${addr.city}, ${addr.state} ${addr.zipCode}${addr.isDefault ? ' (Default)' : ''}
          </option>
        `).join('')}
      </select>
    `;
  }

  // Update counts
  selectedCount.textContent = selectedMeals.length;
  requiredCount.textContent = requiredMealCount;

  // Render selected meals
  selectedContainer.innerHTML = selectedMeals.map(meal => `
    <div class="selected-meal-card" data-meal-id="${meal.id}">
      <img src="${meal.imageUrl || '../img/meals/default.jpg'}" alt="${meal.name}">
      <div class="selected-meal-info">
        <div class="selected-meal-name">${meal.name}</div>
        <div class="selected-meal-meta">${meal.calories} cal</div>
      </div>
      <button class="meal-card-action remove" onclick="removeMealFromSelection('${meal.id}')">
        &times;
      </button>
    </div>
  `).join('');

  // Render available meals
  const selectedIds = selectedMeals.map(m => m.id);
  availableContainer.innerHTML = availableMeals.map(meal => {
    const isSelected = selectedIds.includes(meal.id);
    const isFull = selectedMeals.length >= requiredMealCount;

    return `
      <div class="meal-card ${isSelected ? 'selected' : ''}" data-meal-id="${meal.id}">
        <img class="meal-card-img" src="${meal.imageUrl || '../img/meals/default.jpg'}" alt="${meal.name}">
        <div class="meal-card-body">
          <div class="meal-card-name">${meal.name}</div>
          <div class="meal-card-meta">${meal.category} · ${meal.calories} cal</div>
        </div>
        <button
          class="meal-card-action add"
          onclick="addMealToSelection('${meal.id}')"
          ${isSelected || isFull ? 'disabled' : ''}
        >+</button>
      </div>
    `;
  }).join('');

  // Update save button state
  updateSaveButtonState();
}

function addMealToSelection(mealId) {
  if (selectedMeals.length >= requiredMealCount) return;

  const meal = availableMeals.find(m => m.id === mealId);
  if (!meal || selectedMeals.some(m => m.id === mealId)) return;

  selectedMeals.push({
    id: meal.id,
    name: meal.name,
    category: meal.category,
    calories: meal.calories,
    imageUrl: meal.imageUrl
  });

  renderCustomizeModal();
}

function removeMealFromSelection(mealId) {
  selectedMeals = selectedMeals.filter(m => m.id !== mealId);
  renderCustomizeModal();
}

function handleAddressChange(addressId) {
  selectedAddressId = addressId;
  updateSaveButtonState();
}

function updateSaveButtonState() {
  const saveBtn = document.getElementById('customize-save');
  const isMealsComplete = selectedMeals.length === requiredMealCount;
  const hasAddress = selectedAddressId && userAddresses.length > 0;
  saveBtn.disabled = !isMealsComplete || !hasAddress;
}

function setupCustomizeHandlers(canCustomize) {
  const modal = document.getElementById('order-modal');
  const closeBtn = document.getElementById('modal-close');
  const cancelBtn = document.getElementById('customize-cancel');
  const saveBtn = document.getElementById('customize-save');

  // Close handlers
  const closeModal = () => {
    modal.classList.remove('active');
    currentOrderId = null;
  };

  closeBtn.onclick = closeModal;
  cancelBtn.onclick = closeModal;
  modal.onclick = (e) => {
    if (e.target === modal) closeModal();
  };

  // Disable save if past cutoff
  if (!canCustomize) {
    saveBtn.disabled = true;
    saveBtn.textContent = 'Past Cutoff';
    document.getElementById('customize-error').textContent =
      'This order can no longer be customized (past 48hr cutoff)';
    document.getElementById('customize-error').style.display = 'block';
  } else {
    saveBtn.onclick = saveOrderCustomization;
  }
}

async function saveOrderCustomization() {
  const saveBtn = document.getElementById('customize-save');
  const errorEl = document.getElementById('customize-error');

  errorEl.style.display = 'none';
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving...';

  try {
    const response = await fetch(`${API_URL}/orders/${currentOrderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        addressId: selectedAddressId,
        items: selectedMeals.map(meal => ({
          mealId: meal.id,
          quantity: 1
        }))
      })
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to save changes');
    }

    // Close modal and refresh orders
    document.getElementById('order-modal').classList.remove('active');
    currentOrderId = null;
    currentDateForNewOrder = null;

    // Reload week view
    await loadWeekMeals();

  } catch (error) {
    errorEl.textContent = error.message;
    errorEl.style.display = 'block';
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Changes';
  }
}

// =====================
// Add Meals for New Date
// =====================

let currentDateForNewOrder = null;

async function selectMealsForDate(dateStr) {
  currentDateForNewOrder = dateStr;
  currentOrderId = null;
  selectedMeals = [];
  userAddresses = [];
  selectedAddressId = null;

  const modal = document.getElementById('order-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalLoading = document.getElementById('modal-loading');
  const modalBody = document.getElementById('modal-body');
  const saveBtn = document.getElementById('customize-save');
  const errorEl = document.getElementById('customize-error');

  // Format date for title
  const date = new Date(dateStr + 'T12:00:00');
  const formattedDate = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  // Show modal with loading state
  modal.classList.add('active');
  modalLoading.style.display = 'flex';
  modalBody.style.display = 'none';

  try {
    // Fetch available meals and addresses in parallel
    const [mealsRes, addressesRes] = await Promise.all([
      fetch(`${API_URL}/meals`, { credentials: 'include' }),
      fetch(`${API_URL}/users/addresses`, { credentials: 'include' })
    ]);

    if (!mealsRes.ok) throw new Error('Failed to load meals');

    const mealsData = await mealsRes.json();
    const addressesData = addressesRes.ok ? await addressesRes.json() : { addresses: [] };

    availableMeals = (mealsData.meals || []).filter(m => m.isAvailable);
    userAddresses = addressesData.addresses || [];
    selectedAddressId = (userAddresses.find(a => a.isDefault)?.id) || (userAddresses[0]?.id) || null;

    // Set required meal count from subscription
    const mealsPerDay = userSubscription ? Math.ceil(userSubscription.mealsPerWeek / 7) : 1;
    requiredMealCount = mealsPerDay;

    // Update modal title
    modalTitle.textContent = `Select Meals - ${formattedDate}`;

    // Reset error and save button
    errorEl.style.display = 'none';
    saveBtn.textContent = 'Save Changes';
    saveBtn.disabled = true;

    // Render the modal content
    renderCustomizeModal();

    // Setup handlers for new order
    setupNewOrderHandlers();

    // Show content
    modalLoading.style.display = 'none';
    modalBody.style.display = 'block';

  } catch (error) {
    console.error('Error loading meals:', error);
    modalLoading.innerHTML = `<p class="error-message">${error.message}</p>`;
  }
}

function setupNewOrderHandlers() {
  const modal = document.getElementById('order-modal');
  const closeBtn = document.getElementById('modal-close');
  const cancelBtn = document.getElementById('customize-cancel');
  const saveBtn = document.getElementById('customize-save');

  // Close handlers
  const closeModal = () => {
    modal.classList.remove('active');
    currentOrderId = null;
    currentDateForNewOrder = null;
  };

  closeBtn.onclick = closeModal;
  cancelBtn.onclick = closeModal;
  modal.onclick = (e) => {
    if (e.target === modal) closeModal();
  };

  // Save handler for new order
  saveBtn.onclick = saveNewOrder;
}

async function saveNewOrder() {
  const saveBtn = document.getElementById('customize-save');
  const errorEl = document.getElementById('customize-error');

  errorEl.style.display = 'none';
  saveBtn.disabled = true;
  saveBtn.textContent = 'Creating...';

  try {
    // Create new order for the date
    const response = await fetch(`${API_URL}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        deliveryDate: currentDateForNewOrder,
        addressId: selectedAddressId,
        items: selectedMeals.map(meal => ({
          mealId: meal.id,
          quantity: 1
        }))
      })
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to create order');
    }

    // Close modal and refresh
    document.getElementById('order-modal').classList.remove('active');
    currentDateForNewOrder = null;

    // Reload week view
    await loadWeekMeals();

  } catch (error) {
    errorEl.textContent = error.message;
    errorEl.style.display = 'block';
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save Changes';
  }
}

// =====================
// Settings Page
// =====================

async function initSettings(user) {
  // Populate profile form
  populateProfileForm(user);

  // Setup form handlers
  setupProfileForm();
  setupPasswordForm();

  // Load addresses
  await loadAddresses();
  setupAddressHandlers();
}

function populateProfileForm(user) {
  const firstName = document.getElementById('firstName');
  const lastName = document.getElementById('lastName');
  const email = document.getElementById('email');
  const phone = document.getElementById('phone');

  if (firstName) firstName.value = user.firstName || '';
  if (lastName) lastName.value = user.lastName || '';
  if (email) email.value = user.email || '';
  if (phone) phone.value = user.phone || '';
}

function setupProfileForm() {
  const form = document.getElementById('profile-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const errorEl = document.getElementById('profile-error');
    const successEl = document.getElementById('profile-success');
    const submitBtn = form.querySelector('button[type="submit"]');

    errorEl.style.display = 'none';
    successEl.style.display = 'none';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';

    try {
      const response = await fetch(`${API_URL}/users/profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          firstName: document.getElementById('firstName').value,
          lastName: document.getElementById('lastName').value,
          email: document.getElementById('email').value,
          phone: document.getElementById('phone').value || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update profile');
      }

      successEl.textContent = 'Profile updated successfully!';
      successEl.style.display = 'block';

      // Update localStorage
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      localStorage.setItem('user', JSON.stringify({ ...storedUser, ...data.user }));
    } catch (error) {
      errorEl.textContent = error.message;
      errorEl.style.display = 'block';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Save Changes';
    }
  });
}

function setupPasswordForm() {
  const form = document.getElementById('password-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const errorEl = document.getElementById('password-error');
    const successEl = document.getElementById('password-success');
    const submitBtn = form.querySelector('button[type="submit"]');

    errorEl.style.display = 'none';
    successEl.style.display = 'none';

    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (newPassword !== confirmPassword) {
      errorEl.textContent = 'Passwords do not match';
      errorEl.style.display = 'block';
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Updating...';

    try {
      const response = await fetch(`${API_URL}/users/password`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          currentPassword: document.getElementById('currentPassword').value,
          newPassword: newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update password');
      }

      successEl.textContent = 'Password updated successfully!';
      successEl.style.display = 'block';
      form.reset();
    } catch (error) {
      errorEl.textContent = error.message;
      errorEl.style.display = 'block';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Update Password';
    }
  });
}

// Address Management
let addressToDelete = null;

async function loadAddresses() {
  const container = document.getElementById('addresses-container');
  if (!container) return;

  try {
    const response = await fetch(`${API_URL}/users/addresses`, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to load addresses');
    }

    const data = await response.json();
    const addresses = data.addresses || [];

    if (addresses.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <ion-icon name="location-outline" class="empty-state-icon"></ion-icon>
          <h3 class="empty-state-title">No Addresses</h3>
          <p class="empty-state-text">Add a delivery address to get started</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="address-grid">
        ${addresses.map(addr => `
          <div class="address-card ${addr.isDefault ? 'default' : ''}">
            ${addr.isDefault ? '<span class="address-card-badge">Default</span>' : ''}
            <div class="address-card-content">
              ${addr.street}<br>
              ${addr.city}, ${addr.state} ${addr.zipCode}
            </div>
            <div class="address-card-actions">
              <button class="btn btn--small btn--outline" onclick="editAddress('${addr.id}')">Edit</button>
              <button class="btn btn--small btn--danger btn--outline" onclick="confirmDeleteAddress('${addr.id}')">Delete</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  } catch (error) {
    console.error('Error loading addresses:', error);
    container.innerHTML = '<p class="error-message">Failed to load addresses</p>';
  }
}

function setupAddressHandlers() {
  const addBtn = document.getElementById('add-address-btn');
  const modal = document.getElementById('address-modal');
  const closeBtn = document.getElementById('address-modal-close');
  const cancelBtn = document.getElementById('address-cancel');
  const form = document.getElementById('address-form');

  const deleteModal = document.getElementById('delete-modal');
  const deleteCloseBtn = document.getElementById('delete-modal-close');
  const deleteNoBtn = document.getElementById('delete-modal-no');
  const deleteYesBtn = document.getElementById('delete-modal-yes');

  if (addBtn) {
    addBtn.addEventListener('click', () => openAddressModal());
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', () => closeAddressModal());
  }

  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => closeAddressModal());
  }

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeAddressModal();
    });
  }

  if (form) {
    form.addEventListener('submit', handleAddressSubmit);
  }

  // Delete modal handlers
  if (deleteCloseBtn) {
    deleteCloseBtn.addEventListener('click', () => closeDeleteModal());
  }

  if (deleteNoBtn) {
    deleteNoBtn.addEventListener('click', () => closeDeleteModal());
  }

  if (deleteYesBtn) {
    deleteYesBtn.addEventListener('click', () => deleteAddress());
  }

  if (deleteModal) {
    deleteModal.addEventListener('click', (e) => {
      if (e.target === deleteModal) closeDeleteModal();
    });
  }
}

function openAddressModal(address = null) {
  const modal = document.getElementById('address-modal');
  const title = document.getElementById('address-modal-title');
  const form = document.getElementById('address-form');

  if (address) {
    title.textContent = 'Edit Address';
    document.getElementById('address-id').value = address.id;
    document.getElementById('street').value = address.street;
    document.getElementById('city').value = address.city;
    document.getElementById('state').value = address.state;
    document.getElementById('zipCode').value = address.zipCode;
    document.getElementById('isDefault').checked = address.isDefault;
  } else {
    title.textContent = 'Add Address';
    form.reset();
    document.getElementById('address-id').value = '';
  }

  modal.classList.add('active');
}

function closeAddressModal() {
  const modal = document.getElementById('address-modal');
  modal.classList.remove('active');
}

async function handleAddressSubmit(e) {
  e.preventDefault();

  const errorEl = document.getElementById('address-error');
  const submitBtn = e.target.querySelector('button[type="submit"]');
  const addressId = document.getElementById('address-id').value;

  errorEl.style.display = 'none';
  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving...';

  const addressData = {
    street: document.getElementById('street').value,
    city: document.getElementById('city').value,
    state: document.getElementById('state').value,
    zipCode: document.getElementById('zipCode').value,
    isDefault: document.getElementById('isDefault').checked,
  };

  try {
    const url = addressId
      ? `${API_URL}/users/addresses/${addressId}`
      : `${API_URL}/users/addresses`;

    const response = await fetch(url, {
      method: addressId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(addressData),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to save address');
    }

    closeAddressModal();
    await loadAddresses();
  } catch (error) {
    errorEl.textContent = error.message;
    errorEl.style.display = 'block';
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Save Address';
  }
}

async function editAddress(addressId) {
  try {
    const response = await fetch(`${API_URL}/users/addresses`, {
      credentials: 'include',
    });

    const data = await response.json();
    const address = data.addresses.find(a => a.id === addressId);

    if (address) {
      openAddressModal(address);
    }
  } catch (error) {
    console.error('Error loading address:', error);
  }
}

function confirmDeleteAddress(addressId) {
  addressToDelete = addressId;
  const modal = document.getElementById('delete-modal');
  modal.classList.add('active');
}

function closeDeleteModal() {
  const modal = document.getElementById('delete-modal');
  modal.classList.remove('active');
  addressToDelete = null;
}

async function deleteAddress() {
  if (!addressToDelete) return;

  try {
    const response = await fetch(`${API_URL}/users/addresses/${addressToDelete}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to delete address');
    }

    closeDeleteModal();
    await loadAddresses();
  } catch (error) {
    console.error('Error deleting address:', error);
    alert('Failed to delete address');
  }
}

// =====================
// Subscription Page
// =====================

async function initSubscription() {
  await loadSubscriptionDetails();
}

async function loadSubscriptionDetails() {
  const contentEl = document.getElementById('subscription-content');
  const noSubEl = document.getElementById('no-subscription');

  if (!contentEl) return;

  try {
    const response = await fetch(`${API_URL}/subscriptions/current`, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to fetch subscription');
    }

    const data = await response.json();
    const sub = data.subscription;

    // No active subscription
    if (!sub) {
      contentEl.parentElement.style.display = 'none';
      if (noSubEl) noSubEl.style.display = 'block';
      return;
    }

    contentEl.innerHTML = `
      <div class="subscription-card">
        <div class="subscription-info">
          <div>
            <div class="subscription-plan">${sub.plan.charAt(0).toUpperCase() + sub.plan.slice(1)} Plan</div>
            <div class="subscription-price">${sub.mealsPerWeek} meals per week</div>
          </div>
          <span class="subscription-status ${sub.status}">
            <ion-icon name="${sub.status === 'active' ? 'checkmark-circle' : 'pause-circle'}"></ion-icon>
            ${sub.status}
          </span>
        </div>
        ${sub.currentPeriodEnd ? `
          <div class="subscription-next-billing">
            Next billing: ${formatDate(sub.currentPeriodEnd)}
          </div>
        ` : ''}
      </div>
      <div class="subscription-actions-inline">
        <button class="btn btn--text" id="pause-btn">
          ${sub.status === 'paused' ? 'Resume' : 'Pause'}
        </button>
        <button class="btn btn--text" id="change-plan-btn">
          Change Plan
        </button>
        <button class="btn btn--text btn--text-danger" id="cancel-btn">
          Cancel
        </button>
      </div>
    `;

    // Setup action buttons
    setupSubscriptionActions(sub);
  } catch (error) {
    console.error('Error loading subscription:', error);
    contentEl.innerHTML = '<p class="error-message">Failed to load subscription</p>';
  }
}

function setupSubscriptionActions(subscription) {
  const pauseBtn = document.getElementById('pause-btn');
  const cancelBtn = document.getElementById('cancel-btn');
  const cancelModal = document.getElementById('cancel-modal');

  if (pauseBtn) {
    pauseBtn.textContent = subscription.status === 'paused' ? 'Resume' : 'Pause';
    pauseBtn.addEventListener('click', () => togglePause(subscription.status));
  }

  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      cancelModal.classList.add('active');
    });
  }

  // Cancel modal handlers
  const closeBtn = document.getElementById('cancel-modal-close');
  const noBtn = document.getElementById('cancel-modal-no');
  const yesBtn = document.getElementById('cancel-modal-yes');

  if (closeBtn) closeBtn.addEventListener('click', () => cancelModal.classList.remove('active'));
  if (noBtn) noBtn.addEventListener('click', () => cancelModal.classList.remove('active'));
  if (yesBtn) yesBtn.addEventListener('click', () => cancelSubscription());
}

async function togglePause(currentStatus) {
  const endpoint = currentStatus === 'paused' ? 'resume' : 'pause';

  try {
    const response = await fetch(`${API_URL}/subscriptions/${endpoint}`, {
      method: 'POST',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Failed to ${endpoint} subscription`);
    }

    await loadSubscriptionDetails();
  } catch (error) {
    console.error('Error:', error);
    alert(error.message);
  }
}

async function cancelSubscription() {
  try {
    const response = await fetch(`${API_URL}/subscriptions/current`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Failed to cancel subscription');
    }

    window.location.reload();
  } catch (error) {
    console.error('Error:', error);
    alert(error.message);
  }
}

// =====================
// Initialize Page
// =====================

document.addEventListener('DOMContentLoaded', async () => {
  // Check authentication
  const user = await checkAuth();
  if (!user) return;

  // Setup logout buttons
  setupLogoutButtons();

  // Determine which page we're on and initialize
  const path = window.location.pathname;

  if (path.includes('dashboard')) {
    await initDashboard(user);
  } else if (path.includes('orders')) {
    await initOrders(user);
  } else if (path.includes('settings')) {
    await initSettings(user);
  } else if (path.includes('subscription')) {
    await initSubscription();
  }
});

// Make functions available globally for onclick handlers
window.viewOrder = viewOrder;
window.viewOrderDetails = viewOrderDetails;
window.editAddress = editAddress;
window.confirmDeleteAddress = confirmDeleteAddress;
window.addMealToSelection = addMealToSelection;
window.removeMealFromSelection = removeMealFromSelection;
window.selectMealsForDate = selectMealsForDate;
window.handleAddressChange = handleAddressChange;
