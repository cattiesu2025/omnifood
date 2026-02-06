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
// Dashboard Page
// =====================

async function initDashboard(user) {
  // Set user name
  const userNameEl = document.getElementById('user-name');
  if (userNameEl) {
    userNameEl.textContent = user.firstName;
  }

  // Load subscription info
  await loadSubscriptionInfo();

  // Load upcoming orders
  await loadUpcomingOrders();
}

async function loadSubscriptionInfo() {
  const planEl = document.getElementById('current-plan');
  const mealsEl = document.getElementById('plan-meals');
  const noSubEl = document.getElementById('no-subscription');

  try {
    const response = await fetch(`${API_URL}/subscriptions/current`, {
      credentials: 'include',
    });

    if (!response.ok) {
      // No subscription
      if (planEl) planEl.textContent = '—';
      if (mealsEl) mealsEl.textContent = 'No active subscription';
      if (noSubEl) noSubEl.style.display = 'block';
      return null;
    }

    const data = await response.json();
    const sub = data.subscription;

    if (planEl) {
      planEl.textContent = sub.plan.charAt(0).toUpperCase() + sub.plan.slice(1);
    }
    if (mealsEl) {
      mealsEl.textContent = `${sub.mealsPerWeek} meals per week`;
    }

    return sub;
  } catch (error) {
    console.error('Error loading subscription:', error);
    return null;
  }
}

async function loadUpcomingOrders() {
  const container = document.getElementById('upcoming-orders');
  if (!container) return;

  try {
    const response = await fetch(`${API_URL}/orders/upcoming`, {
      credentials: 'include',
    });

    if (!response.ok) {
      container.innerHTML = renderEmptyOrders();
      return;
    }

    const data = await response.json();
    const orders = data.orders || [];

    if (orders.length === 0) {
      container.innerHTML = renderEmptyOrders();
      return;
    }

    container.innerHTML = renderOrdersList(orders.slice(0, 5));

    // Update next delivery card
    const nextDeliveryEl = document.getElementById('next-delivery');
    const deliveryMealsEl = document.getElementById('delivery-meals');
    if (nextDeliveryEl && orders.length > 0) {
      nextDeliveryEl.textContent = formatDate(orders[0].deliveryDate);
      deliveryMealsEl.textContent = `${orders[0].items?.length || 0} meals`;
    }
  } catch (error) {
    console.error('Error loading orders:', error);
    container.innerHTML = '<p class="error-message">Failed to load orders</p>';
  }
}

function renderEmptyOrders() {
  return `
    <div class="empty-state">
      <ion-icon name="receipt-outline" class="empty-state-icon"></ion-icon>
      <h3 class="empty-state-title">No Upcoming Orders</h3>
      <p class="empty-state-text">Your upcoming meal deliveries will appear here</p>
    </div>
  `;
}

function renderOrdersList(orders) {
  return `
    <ul class="orders-list">
      ${orders.map(order => `
        <li class="order-item">
          <div>
            <div class="order-date">${formatDate(order.deliveryDate)}</div>
            <div class="order-meals">${order.items?.length || 0} meals</div>
          </div>
          <span class="order-status ${order.status}">${order.status}</span>
          <button class="btn btn--small btn--outline" onclick="viewOrder('${order.id}')">
            View
          </button>
        </li>
      `).join('')}
    </ul>
  `;
}

// =====================
// Orders Page
// =====================

async function initOrders() {
  await loadUpcomingOrders();
  await loadOrderHistory();
}

async function loadOrderHistory() {
  const container = document.getElementById('order-history');
  if (!container) return;

  try {
    const response = await fetch(`${API_URL}/orders`, {
      credentials: 'include',
    });

    if (!response.ok) {
      container.innerHTML = renderEmptyOrders();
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

    container.innerHTML = renderOrdersList(pastOrders);
  } catch (error) {
    console.error('Error loading order history:', error);
    container.innerHTML = '<p class="error-message">Failed to load order history</p>';
  }
}

function viewOrder(orderId) {
  // TODO: Implement order details modal
  console.log('View order:', orderId);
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
  const actionsEl = document.getElementById('subscription-actions');

  if (!contentEl) return;

  try {
    const response = await fetch(`${API_URL}/subscriptions/current`, {
      credentials: 'include',
    });

    if (!response.ok) {
      // No subscription
      contentEl.parentElement.style.display = 'none';
      if (noSubEl) noSubEl.style.display = 'block';
      return;
    }

    const data = await response.json();
    const sub = data.subscription;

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
    `;

    if (actionsEl) actionsEl.style.display = 'block';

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
    pauseBtn.textContent = subscription.status === 'paused' ? 'Resume Subscription' : 'Pause Subscription';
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
    await initOrders();
  } else if (path.includes('settings')) {
    await initSettings(user);
  } else if (path.includes('subscription')) {
    await initSubscription();
  }
});

// Make functions available globally for onclick handlers
window.viewOrder = viewOrder;
window.editAddress = editAddress;
window.confirmDeleteAddress = confirmDeleteAddress;
