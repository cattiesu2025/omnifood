// API Base URL
const API_URL = 'http://localhost:3001/api/v1';

// Check auth and redirect if not admin
async function checkAdminAuth() {
  try {
    const response = await fetch(`${API_URL}/auth/me`, {
      credentials: 'include',
    });

    if (!response.ok) {
      window.location.href = '../login.html';
      return null;
    }

    const data = await response.json();

    if (data.user.role !== 'admin') {
      window.location.href = '../account/dashboard.html';
      return null;
    }

    return data.user;
  } catch (error) {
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
  window.location.href = '../index.html';
}

// Setup logout buttons
function setupLogout() {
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

// Format currency
function formatCurrency(cents) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100);
}

// Format date
function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// Format time ago
function timeAgo(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateString);
}

// =====================
// DASHBOARD PAGE
// =====================

async function loadDashboard() {
  await loadStats();
  await loadRecentOrders();
  await loadRecentActivity();
}

async function loadStats() {
  try {
    const response = await fetch(`${API_URL}/admin/stats`, {
      credentials: 'include',
    });

    if (!response.ok) throw new Error('Failed to load stats');

    const { stats } = await response.json();

    // Update subscriber stats
    document.getElementById('stat-subscribers').textContent = stats.subscribers.total;
    document.getElementById('stat-subscribers-detail').textContent =
      `${stats.subscribers.active} active, ${stats.subscribers.paused} paused`;

    // Update revenue
    document.getElementById('stat-revenue').textContent = formatCurrency(stats.revenue.monthly);
    document.getElementById('stat-revenue-detail').textContent = 'This month';

    // Update orders
    document.getElementById('stat-orders').textContent = stats.orders.thisWeek;
    document.getElementById('stat-orders-detail').textContent = 'This week';

    // Update meals
    document.getElementById('stat-meals').textContent = stats.meals.active;
    document.getElementById('stat-meals-detail').textContent = `${stats.meals.total} total`;
  } catch (error) {
    console.error('Load stats error:', error);
  }
}

async function loadRecentOrders() {
  const container = document.getElementById('recent-orders-container');
  if (!container) return;

  try {
    const response = await fetch(`${API_URL}/admin/orders?date=week`, {
      credentials: 'include',
    });

    if (!response.ok) throw new Error('Failed to load orders');

    const { orders } = await response.json();

    if (orders.length === 0) {
      container.innerHTML = `
        <div class="admin-empty">
          <ion-icon name="receipt-outline" class="admin-empty-icon"></ion-icon>
          <h3 class="admin-empty-title">No recent orders</h3>
          <p class="admin-empty-text">Orders will appear here once customers start ordering.</p>
        </div>
      `;
      return;
    }

    const recentOrders = orders.slice(0, 5);

    container.innerHTML = `
      <table class="admin-table">
        <thead>
          <tr>
            <th>Order ID</th>
            <th>Customer</th>
            <th>Delivery Date</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${recentOrders
            .map(
              (order) => `
            <tr>
              <td>${order.id.slice(0, 8)}...</td>
              <td>${order.user.firstName} ${order.user.lastName}</td>
              <td>${formatDate(order.deliveryDate)}</td>
              <td><span class="status-badge ${order.status}">${order.status}</span></td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    `;
  } catch (error) {
    console.error('Load recent orders error:', error);
    container.innerHTML = '<p class="error-message">Failed to load orders</p>';
  }
}

async function loadRecentActivity() {
  const container = document.getElementById('activity-feed');
  if (!container) return;

  try {
    const response = await fetch(`${API_URL}/admin/activity`, {
      credentials: 'include',
    });

    if (!response.ok) throw new Error('Failed to load activity');

    const { activities } = await response.json();

    if (activities.length === 0) {
      container.innerHTML = `
        <div class="admin-empty">
          <p class="admin-empty-text">No recent activity</p>
        </div>
      `;
      return;
    }

    container.innerHTML = activities
      .map(
        (activity) => `
      <div class="activity-item">
        <div class="activity-icon ${activity.type}">
          <ion-icon name="${
            activity.type === 'new-user'
              ? 'person-add-outline'
              : activity.type === 'new-order'
              ? 'receipt-outline'
              : 'card-outline'
          }"></ion-icon>
        </div>
        <div class="activity-content">
          <p class="activity-text">${activity.text}</p>
          <p class="activity-time">${timeAgo(activity.time)}</p>
        </div>
      </div>
    `
      )
      .join('');
  } catch (error) {
    console.error('Load activity error:', error);
    container.innerHTML = '<p class="error-message">Failed to load activity</p>';
  }
}

// =====================
// MEALS PAGE
// =====================

let allMeals = [];
let currentMealTags = [];

async function loadMeals() {
  const container = document.getElementById('meals-container');
  if (!container) return;

  try {
    const response = await fetch(`${API_URL}/admin/meals`, {
      credentials: 'include',
    });

    if (!response.ok) throw new Error('Failed to load meals');

    const { meals } = await response.json();
    allMeals = meals;

    renderMeals(meals);
  } catch (error) {
    console.error('Load meals error:', error);
    container.innerHTML = '<p class="error-message">Failed to load meals</p>';
  }
}

function renderMeals(meals) {
  const container = document.getElementById('meals-container');

  if (meals.length === 0) {
    container.innerHTML = `
      <div class="admin-empty">
        <ion-icon name="restaurant-outline" class="admin-empty-icon"></ion-icon>
        <h3 class="admin-empty-title">No meals found</h3>
        <p class="admin-empty-text">Add your first meal to get started.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <table class="admin-table">
      <thead>
        <tr>
          <th>Image</th>
          <th>Name</th>
          <th>Category</th>
          <th>Calories</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${meals
          .map(
            (meal) => `
          <tr>
            <td>
              ${
                meal.imageUrl
                  ? `<img src="${meal.imageUrl}" alt="${meal.name}" class="meal-image" />`
                  : '<div class="meal-image" style="background: #eee; display: flex; align-items: center; justify-content: center;"><ion-icon name="image-outline"></ion-icon></div>'
              }
            </td>
            <td><strong>${meal.name}</strong></td>
            <td>${meal.category}</td>
            <td>${meal.calories} cal</td>
            <td>
              <span class="status-badge ${meal.isAvailable ? 'available' : 'unavailable'}">
                ${meal.isAvailable ? 'Available' : 'Unavailable'}
              </span>
            </td>
            <td>
              <div class="table-actions">
                <button class="action-btn edit" onclick="editMeal('${meal.id}')">
                  <ion-icon name="create-outline"></ion-icon>
                </button>
                <button class="action-btn delete" onclick="confirmDeleteMeal('${meal.id}')">
                  <ion-icon name="trash-outline"></ion-icon>
                </button>
              </div>
            </td>
          </tr>
        `
          )
          .join('')}
      </tbody>
    </table>
  `;
}

function filterMeals() {
  const category = document.getElementById('filter-category')?.value || '';
  const status = document.getElementById('filter-status')?.value || '';
  const search = document.getElementById('filter-search')?.value.toLowerCase() || '';

  let filtered = allMeals;

  if (category) {
    filtered = filtered.filter((m) => m.category === category);
  }

  if (status === 'available') {
    filtered = filtered.filter((m) => m.isAvailable);
  } else if (status === 'unavailable') {
    filtered = filtered.filter((m) => !m.isAvailable);
  }

  if (search) {
    filtered = filtered.filter((m) => m.name.toLowerCase().includes(search));
  }

  renderMeals(filtered);
}

function openMealModal(meal = null) {
  const modal = document.getElementById('meal-modal');
  const title = document.getElementById('meal-modal-title');
  const form = document.getElementById('meal-form');

  document.getElementById('meal-id').value = meal?.id || '';
  document.getElementById('meal-name').value = meal?.name || '';
  document.getElementById('meal-category').value = meal?.category || '';
  document.getElementById('meal-calories').value = meal?.calories || '';
  document.getElementById('meal-description').value = meal?.description || '';
  document.getElementById('meal-image').value = meal?.imageUrl || '';
  document.getElementById('meal-available').checked = meal?.isAvailable ?? true;

  // Handle tags
  currentMealTags = meal?.tags ? JSON.parse(meal.tags) : [];
  renderTags();

  title.textContent = meal ? 'Edit Meal' : 'Add Meal';
  modal.classList.add('active');
}

function closeMealModal() {
  document.getElementById('meal-modal').classList.remove('active');
  document.getElementById('meal-form').reset();
  document.getElementById('meal-error').style.display = 'none';
  currentMealTags = [];
}

function renderTags() {
  const container = document.getElementById('tags-container');
  const input = document.getElementById('tags-input');

  container.innerHTML = '';

  currentMealTags.forEach((tag, index) => {
    const tagEl = document.createElement('span');
    tagEl.className = 'tag';
    tagEl.innerHTML = `${tag} <span class="tag-remove" onclick="removeTag(${index})">&times;</span>`;
    container.appendChild(tagEl);
  });

  container.appendChild(input);
  document.getElementById('meal-tags').value = JSON.stringify(currentMealTags);
}

function addTag(tag) {
  if (tag && !currentMealTags.includes(tag)) {
    currentMealTags.push(tag);
    renderTags();
  }
}

function removeTag(index) {
  currentMealTags.splice(index, 1);
  renderTags();
}

function editMeal(id) {
  const meal = allMeals.find((m) => m.id === id);
  if (meal) openMealModal(meal);
}

let mealToDelete = null;

function confirmDeleteMeal(id) {
  mealToDelete = id;
  document.getElementById('delete-modal').classList.add('active');
}

function closeDeleteModal() {
  mealToDelete = null;
  document.getElementById('delete-modal').classList.remove('active');
}

async function deleteMeal() {
  if (!mealToDelete) return;

  try {
    const response = await fetch(`${API_URL}/admin/meals/${mealToDelete}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) throw new Error('Failed to delete meal');

    closeDeleteModal();
    loadMeals();
  } catch (error) {
    console.error('Delete meal error:', error);
    alert('Failed to delete meal');
  }
}

async function saveMeal(e) {
  e.preventDefault();

  const id = document.getElementById('meal-id').value;
  const errorDiv = document.getElementById('meal-error');

  const data = {
    name: document.getElementById('meal-name').value,
    category: document.getElementById('meal-category').value,
    calories: parseInt(document.getElementById('meal-calories').value),
    description: document.getElementById('meal-description').value,
    imageUrl: document.getElementById('meal-image').value || null,
    tags: JSON.stringify(currentMealTags),
    isAvailable: document.getElementById('meal-available').checked,
  };

  try {
    const response = await fetch(`${API_URL}/admin/meals${id ? `/${id}` : ''}`, {
      method: id ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const result = await response.json();
      throw new Error(result.error || 'Failed to save meal');
    }

    closeMealModal();
    loadMeals();
  } catch (error) {
    errorDiv.textContent = error.message;
    errorDiv.style.display = 'block';
  }
}

// =====================
// ORDERS PAGE
// =====================

let allOrders = [];
let currentOrderId = null;

async function loadOrders() {
  const container = document.getElementById('orders-container');
  if (!container) return;

  try {
    const response = await fetch(`${API_URL}/admin/orders`, {
      credentials: 'include',
    });

    if (!response.ok) throw new Error('Failed to load orders');

    const { orders } = await response.json();
    allOrders = orders;

    renderOrders(orders);
  } catch (error) {
    console.error('Load orders error:', error);
    container.innerHTML = '<p class="error-message">Failed to load orders</p>';
  }
}

function renderOrders(orders) {
  const container = document.getElementById('orders-container');

  if (orders.length === 0) {
    container.innerHTML = `
      <div class="admin-empty">
        <ion-icon name="receipt-outline" class="admin-empty-icon"></ion-icon>
        <h3 class="admin-empty-title">No orders found</h3>
        <p class="admin-empty-text">Orders will appear here once customers start ordering.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <table class="admin-table">
      <thead>
        <tr>
          <th>Order ID</th>
          <th>Customer</th>
          <th>Meals</th>
          <th>Delivery Date</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${orders
          .map(
            (order) => `
          <tr>
            <td>${order.id.slice(0, 8)}...</td>
            <td>${order.user.firstName} ${order.user.lastName}</td>
            <td>${order.items.length} item${order.items.length !== 1 ? 's' : ''}</td>
            <td>${formatDate(order.deliveryDate)}</td>
            <td><span class="status-badge ${order.status}">${order.status}</span></td>
            <td>
              <div class="table-actions">
                <button class="action-btn view" onclick="viewOrder('${order.id}')">
                  <ion-icon name="eye-outline"></ion-icon>
                </button>
              </div>
            </td>
          </tr>
        `
          )
          .join('')}
      </tbody>
    </table>
  `;
}

function filterOrders() {
  const status = document.getElementById('filter-status')?.value || '';
  const date = document.getElementById('filter-date')?.value || '';
  const search = document.getElementById('filter-search')?.value.toLowerCase() || '';

  let filtered = allOrders;

  if (status) {
    filtered = filtered.filter((o) => o.status === status);
  }

  if (date === 'today') {
    const today = new Date().toDateString();
    filtered = filtered.filter((o) => new Date(o.deliveryDate).toDateString() === today);
  } else if (date === 'week') {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    filtered = filtered.filter((o) => new Date(o.deliveryDate) >= weekAgo);
  } else if (date === 'month') {
    const monthAgo = new Date();
    monthAgo.setMonth(monthAgo.getMonth() - 1);
    filtered = filtered.filter((o) => new Date(o.deliveryDate) >= monthAgo);
  }

  if (search) {
    filtered = filtered.filter(
      (o) =>
        o.id.toLowerCase().includes(search) ||
        `${o.user.firstName} ${o.user.lastName}`.toLowerCase().includes(search)
    );
  }

  renderOrders(filtered);
}

async function viewOrder(id) {
  currentOrderId = id;
  const modal = document.getElementById('order-modal');
  const details = document.getElementById('order-details');

  modal.classList.add('active');
  details.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

  try {
    const response = await fetch(`${API_URL}/admin/orders/${id}`, {
      credentials: 'include',
    });

    if (!response.ok) throw new Error('Failed to load order');

    const { order } = await response.json();

    document.getElementById('order-status').value = order.status;

    details.innerHTML = `
      <div style="margin-bottom: 2rem;">
        <p><strong>Order ID:</strong> ${order.id}</p>
        <p><strong>Customer:</strong> ${order.user.firstName} ${order.user.lastName}</p>
        <p><strong>Email:</strong> ${order.user.email}</p>
        <p><strong>Delivery Date:</strong> ${formatDate(order.deliveryDate)}</p>
      </div>
      <h4 style="margin-bottom: 1rem; font-size: 1.6rem;">Meals</h4>
      <ul style="list-style: none; display: flex; flex-direction: column; gap: 0.8rem;">
        ${order.items
          .map(
            (item) => `
          <li style="padding: 1rem; background: #f5f5f5; border-radius: 8px;">
            <strong>${item.meal.name}</strong> x ${item.quantity}
            <br><span style="color: #666; font-size: 1.3rem;">${item.meal.category} - ${item.meal.calories} cal</span>
          </li>
        `
          )
          .join('')}
      </ul>
    `;
  } catch (error) {
    console.error('View order error:', error);
    details.innerHTML = '<p class="error-message">Failed to load order details</p>';
  }
}

function closeOrderModal() {
  document.getElementById('order-modal').classList.remove('active');
  currentOrderId = null;
}

async function updateOrderStatus() {
  if (!currentOrderId) return;

  const status = document.getElementById('order-status').value;
  const errorDiv = document.getElementById('order-error');

  try {
    const response = await fetch(`${API_URL}/admin/orders/${currentOrderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status }),
    });

    if (!response.ok) throw new Error('Failed to update order');

    closeOrderModal();
    loadOrders();
  } catch (error) {
    errorDiv.textContent = error.message;
    errorDiv.style.display = 'block';
  }
}

// =====================
// USERS PAGE
// =====================

let allUsers = [];

async function loadUsers() {
  const container = document.getElementById('users-container');
  if (!container) return;

  try {
    const response = await fetch(`${API_URL}/admin/users`, {
      credentials: 'include',
    });

    if (!response.ok) throw new Error('Failed to load users');

    const { users } = await response.json();
    allUsers = users;

    renderUsers(users);
  } catch (error) {
    console.error('Load users error:', error);
    container.innerHTML = '<p class="error-message">Failed to load users</p>';
  }
}

function renderUsers(users) {
  const container = document.getElementById('users-container');

  if (users.length === 0) {
    container.innerHTML = `
      <div class="admin-empty">
        <ion-icon name="people-outline" class="admin-empty-icon"></ion-icon>
        <h3 class="admin-empty-title">No users found</h3>
        <p class="admin-empty-text">Users will appear here once they register.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <table class="admin-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Email</th>
          <th>Subscription</th>
          <th>Joined</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${users
          .map((user) => {
            const sub = user.subscriptions[0];
            return `
          <tr>
            <td><strong>${user.firstName} ${user.lastName}</strong></td>
            <td>${user.email}</td>
            <td>
              ${
                sub
                  ? `<span class="status-badge ${sub.status}">${sub.plan} - ${sub.status}</span>`
                  : '<span style="color: #888;">No subscription</span>'
              }
            </td>
            <td>${formatDate(user.createdAt)}</td>
            <td>
              <div class="table-actions">
                <button class="action-btn view" onclick="viewUser('${user.id}')">
                  <ion-icon name="eye-outline"></ion-icon>
                </button>
              </div>
            </td>
          </tr>
        `;
          })
          .join('')}
      </tbody>
    </table>
  `;
}

function filterUsers() {
  const subscription = document.getElementById('filter-subscription')?.value || '';
  const search = document.getElementById('filter-search')?.value.toLowerCase() || '';

  let filtered = allUsers;

  if (subscription === 'active') {
    filtered = filtered.filter((u) => u.subscriptions[0]?.status === 'active');
  } else if (subscription === 'paused') {
    filtered = filtered.filter((u) => u.subscriptions[0]?.status === 'paused');
  } else if (subscription === 'cancelled') {
    filtered = filtered.filter((u) => u.subscriptions[0]?.status === 'cancelled');
  } else if (subscription === 'none') {
    filtered = filtered.filter((u) => u.subscriptions.length === 0);
  }

  if (search) {
    filtered = filtered.filter(
      (u) =>
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search)
    );
  }

  renderUsers(filtered);
}

async function viewUser(id) {
  const modal = document.getElementById('user-modal');
  const details = document.getElementById('user-details');

  modal.classList.add('active');
  details.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

  try {
    const response = await fetch(`${API_URL}/admin/users/${id}`, {
      credentials: 'include',
    });

    if (!response.ok) throw new Error('Failed to load user');

    const { user } = await response.json();
    const sub = user.subscriptions[0];

    details.innerHTML = `
      <div style="margin-bottom: 2rem;">
        <h4 style="margin-bottom: 1rem; font-size: 1.8rem;">${user.firstName} ${user.lastName}</h4>
        <p><strong>Email:</strong> ${user.email}</p>
        <p><strong>Phone:</strong> ${user.phone || 'Not provided'}</p>
        <p><strong>Joined:</strong> ${formatDate(user.createdAt)}</p>
      </div>

      <h4 style="margin-bottom: 1rem; font-size: 1.6rem;">Subscription</h4>
      ${
        sub
          ? `
        <div style="padding: 1.6rem; background: #f5f5f5; border-radius: 8px; margin-bottom: 2rem;">
          <p><strong>Plan:</strong> ${sub.plan}</p>
          <p><strong>Status:</strong> <span class="status-badge ${sub.status}">${sub.status}</span></p>
          <p><strong>Meals/Week:</strong> ${sub.mealsPerWeek}</p>
          ${sub.currentPeriodEnd ? `<p><strong>Renews:</strong> ${formatDate(sub.currentPeriodEnd)}</p>` : ''}
        </div>
      `
          : '<p style="color: #888; margin-bottom: 2rem;">No active subscription</p>'
      }

      <h4 style="margin-bottom: 1rem; font-size: 1.6rem;">Recent Orders</h4>
      ${
        user.orders.length > 0
          ? `
        <ul style="list-style: none; display: flex; flex-direction: column; gap: 0.8rem;">
          ${user.orders
            .map(
              (order) => `
            <li style="padding: 1rem; background: #f5f5f5; border-radius: 8px; display: flex; justify-content: space-between; align-items: center;">
              <span>${formatDate(order.deliveryDate)}</span>
              <span class="status-badge ${order.status}">${order.status}</span>
            </li>
          `
            )
            .join('')}
        </ul>
      `
          : '<p style="color: #888;">No orders yet</p>'
      }
    `;
  } catch (error) {
    console.error('View user error:', error);
    details.innerHTML = '<p class="error-message">Failed to load user details</p>';
  }
}

function closeUserModal() {
  document.getElementById('user-modal').classList.remove('active');
}

// =====================
// INITIALIZATION
// =====================

document.addEventListener('DOMContentLoaded', async () => {
  const user = await checkAdminAuth();
  if (!user) return;

  setupLogout();

  // Determine which page we're on and load appropriate data
  const path = window.location.pathname;

  if (path.includes('dashboard')) {
    loadDashboard();
  } else if (path.includes('meals')) {
    loadMeals();
    setupMealsPage();
  } else if (path.includes('orders')) {
    loadOrders();
    setupOrdersPage();
  } else if (path.includes('users')) {
    loadUsers();
    setupUsersPage();
  }
});

function setupMealsPage() {
  // Add meal button
  const addBtn = document.getElementById('add-meal-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => openMealModal());
  }

  // Modal controls
  document.getElementById('meal-modal-close')?.addEventListener('click', closeMealModal);
  document.getElementById('meal-cancel')?.addEventListener('click', closeMealModal);
  document.getElementById('meal-form')?.addEventListener('submit', saveMeal);

  // Delete modal
  document.getElementById('delete-modal-close')?.addEventListener('click', closeDeleteModal);
  document.getElementById('delete-modal-no')?.addEventListener('click', closeDeleteModal);
  document.getElementById('delete-modal-yes')?.addEventListener('click', deleteMeal);

  // Tags input
  const tagsInput = document.getElementById('tags-input');
  if (tagsInput) {
    tagsInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addTag(tagsInput.value.trim());
        tagsInput.value = '';
      }
    });
  }

  // Filters
  document.getElementById('filter-category')?.addEventListener('change', filterMeals);
  document.getElementById('filter-status')?.addEventListener('change', filterMeals);
  document.getElementById('filter-search')?.addEventListener('input', filterMeals);
}

function setupOrdersPage() {
  // Modal controls
  document.getElementById('order-modal-close')?.addEventListener('click', closeOrderModal);
  document.getElementById('order-cancel')?.addEventListener('click', closeOrderModal);
  document.getElementById('order-save')?.addEventListener('click', updateOrderStatus);

  // Filters
  document.getElementById('filter-status')?.addEventListener('change', filterOrders);
  document.getElementById('filter-date')?.addEventListener('change', filterOrders);
  document.getElementById('filter-search')?.addEventListener('input', filterOrders);
}

function setupUsersPage() {
  // Modal controls
  document.getElementById('user-modal-close')?.addEventListener('click', closeUserModal);
  document.getElementById('user-close')?.addEventListener('click', closeUserModal);

  // Filters
  document.getElementById('filter-subscription')?.addEventListener('change', filterUsers);
  document.getElementById('filter-search')?.addEventListener('input', filterUsers);
}
