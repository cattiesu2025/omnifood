// API Base URL
const API_URL = "http://localhost:3001/api/v1";

// Check auth and redirect if not admin
async function checkAdminAuth() {
  try {
    const response = await fetch(`${API_URL}/auth/me`, {
      credentials: "include",
    });

    if (!response.ok) {
      window.location.href = "../login.html";
      return null;
    }

    const data = await response.json();

    if (data.user.role !== "admin") {
      window.location.href = "../account/orders.html";
      return null;
    }

    return data.user;
  } catch (error) {
    window.location.href = "../login.html";
    return null;
  }
}

// Logout function
async function logout() {
  try {
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
  } catch (error) {
    console.error("Logout error:", error);
  }

  localStorage.removeItem("user");
  window.location.href = "../index.html";
}

// Setup logout buttons
function setupLogout() {
  const logoutBtn = document.getElementById("logout-btn");
  const sidebarLogout = document.getElementById("sidebar-logout");

  if (logoutBtn) {
    logoutBtn.addEventListener("click", (e) => {
      e.preventDefault();
      logout();
    });
  }

  if (sidebarLogout) {
    sidebarLogout.addEventListener("click", (e) => {
      e.preventDefault();
      logout();
    });
  }
}

// Format currency
function formatCurrency(cents) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

// Format date
function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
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

  if (diffMins < 1) return "Just now";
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
      credentials: "include",
    });

    if (!response.ok) throw new Error("Failed to load stats");

    const { stats } = await response.json();

    // Update subscriber stats
    document.getElementById("stat-subscribers").textContent =
      stats.subscribers.total;
    document.getElementById("stat-subscribers-detail").textContent =
      `${stats.subscribers.active} active, ${stats.subscribers.paused} paused`;

    // Update revenue
    document.getElementById("stat-revenue").textContent = formatCurrency(
      stats.revenue.monthly,
    );
    document.getElementById("stat-revenue-detail").textContent = "This month";

    // Update orders
    document.getElementById("stat-orders").textContent = stats.orders.thisWeek;
    document.getElementById("stat-orders-detail").textContent = "This week";

    // Update meals
    document.getElementById("stat-meals").textContent = stats.meals.active;
    document.getElementById("stat-meals-detail").textContent =
      `${stats.meals.total} total`;
  } catch (error) {
    console.error("Load stats error:", error);
  }
}

async function loadRecentOrders() {
  const container = document.getElementById("recent-orders-container");
  if (!container) return;

  try {
    const response = await fetch(`${API_URL}/admin/orders?date=week`, {
      credentials: "include",
    });

    if (!response.ok) throw new Error("Failed to load orders");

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
          `,
            )
            .join("")}
        </tbody>
      </table>
    `;
  } catch (error) {
    console.error("Load recent orders error:", error);
    container.innerHTML = '<p class="error-message">Failed to load orders</p>';
  }
}

async function loadRecentActivity() {
  const container = document.getElementById("activity-feed");
  if (!container) return;

  try {
    const response = await fetch(`${API_URL}/admin/activity`, {
      credentials: "include",
    });

    if (!response.ok) throw new Error("Failed to load activity");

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
            activity.type === "new-user"
              ? "person-add-outline"
              : activity.type === "new-order"
                ? "receipt-outline"
                : "card-outline"
          }"></ion-icon>
        </div>
        <div class="activity-content">
          <p class="activity-text">${activity.text}</p>
          <p class="activity-time">${timeAgo(activity.time)}</p>
        </div>
      </div>
    `,
      )
      .join("");
  } catch (error) {
    console.error("Load activity error:", error);
    container.innerHTML =
      '<p class="error-message">Failed to load activity</p>';
  }
}

// =====================
// MEALS PAGE
// =====================

let allMeals = [];
let currentMealTags = [];

async function loadMeals() {
  const container = document.getElementById("meals-container");
  if (!container) return;

  try {
    const response = await fetch(`${API_URL}/admin/meals`, {
      credentials: "include",
    });

    if (!response.ok) throw new Error("Failed to load meals");

    const { meals } = await response.json();
    allMeals = meals;

    renderMeals(meals);
  } catch (error) {
    console.error("Load meals error:", error);
    container.innerHTML = '<p class="error-message">Failed to load meals</p>';
  }
}

function renderMeals(meals) {
  const container = document.getElementById("meals-container");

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
              <span class="status-badge ${meal.isAvailable ? "available" : "unavailable"}">
                ${meal.isAvailable ? "Available" : "Unavailable"}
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
        `,
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function filterMeals() {
  const category = document.getElementById("filter-category")?.value || "";
  const status = document.getElementById("filter-status")?.value || "";
  const search =
    document.getElementById("filter-search")?.value.toLowerCase() || "";

  let filtered = allMeals;

  if (category) {
    filtered = filtered.filter((m) => m.category === category);
  }

  if (status === "available") {
    filtered = filtered.filter((m) => m.isAvailable);
  } else if (status === "unavailable") {
    filtered = filtered.filter((m) => !m.isAvailable);
  }

  if (search) {
    filtered = filtered.filter((m) => m.name.toLowerCase().includes(search));
  }

  renderMeals(filtered);
}

function openMealModal(meal = null) {
  const modal = document.getElementById("meal-modal");
  const title = document.getElementById("meal-modal-title");

  document.getElementById("meal-id").value = meal?.id || "";
  document.getElementById("meal-name").value = meal?.name || "";
  document.getElementById("meal-calories").value = meal?.calories || "";
  document.getElementById("meal-description").value = meal?.description || "";
  document.getElementById("meal-image").value = meal?.imageUrl || "";
  document.getElementById("meal-available").checked = meal?.isAvailable ?? true;

  // Handle categories (checkboxes)
  const categoryCheckboxes = document.querySelectorAll(
    'input[name="meal-category"]',
  );
  const mealCategories = meal?.category ? meal.category.split(", ") : [];
  categoryCheckboxes.forEach((cb) => {
    cb.checked = mealCategories.includes(cb.value);
  });
  updateCategoryDisplay();

  // Handle tags
  currentMealTags = meal?.tags ? JSON.parse(meal.tags) : [];
  renderTags();

  title.textContent = meal ? "Edit Meal" : "Add Meal";
  modal.classList.add("active");
}

function closeMealModal() {
  document.getElementById("meal-modal").classList.remove("active");
  document.getElementById("meal-form").reset();
  document.getElementById("meal-error").style.display = "none";
  document.getElementById("category-accordion")?.classList.remove("open");
  updateCategoryDisplay();
  currentMealTags = [];
}

// Category accordion functions
function toggleCategoryAccordion() {
  const accordion = document.getElementById("category-accordion");
  accordion.classList.toggle("open");
}

function updateCategoryDisplay() {
  const display = document.getElementById("category-display");
  const selected = Array.from(
    document.querySelectorAll('input[name="meal-category"]:checked'),
  ).map((cb) => cb.value);

  if (selected.length === 0) {
    display.textContent = "Select categories";
    display.classList.remove("has-selection");
  } else {
    display.textContent = selected.join(", ");
    display.classList.add("has-selection");
  }
}

function renderTags() {
  const container = document.getElementById("tags-container");
  const input = document.getElementById("tags-input");

  container.innerHTML = "";

  currentMealTags.forEach((tag, index) => {
    const tagEl = document.createElement("span");
    tagEl.className = "tag";
    tagEl.innerHTML = `${tag} <span class="tag-remove" onclick="removeTag(${index})">&times;</span>`;
    container.appendChild(tagEl);
  });

  container.appendChild(input);
  document.getElementById("meal-tags").value = JSON.stringify(currentMealTags);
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
  document.getElementById("delete-modal").classList.add("active");
}

function closeDeleteModal() {
  mealToDelete = null;
  document.getElementById("delete-modal").classList.remove("active");
}

async function deleteMeal() {
  if (!mealToDelete) return;

  try {
    const response = await fetch(`${API_URL}/admin/meals/${mealToDelete}`, {
      method: "DELETE",
      credentials: "include",
    });

    if (!response.ok) throw new Error("Failed to delete meal");

    closeDeleteModal();
    loadMeals();
  } catch (error) {
    console.error("Delete meal error:", error);
    alert("Failed to delete meal");
  }
}

async function saveMeal(e) {
  e.preventDefault();

  const id = document.getElementById("meal-id").value;
  const errorDiv = document.getElementById("meal-error");

  // Get selected categories
  const selectedCategories = Array.from(
    document.querySelectorAll('input[name="meal-category"]:checked'),
  ).map((cb) => cb.value);

  const data = {
    name: document.getElementById("meal-name").value,
    category: selectedCategories.join(", "),
    calories: parseInt(document.getElementById("meal-calories").value),
    description: document.getElementById("meal-description").value,
    imageUrl: document.getElementById("meal-image").value || null,
    tags: JSON.stringify(currentMealTags),
    isAvailable: document.getElementById("meal-available").checked,
  };

  try {
    const response = await fetch(
      `${API_URL}/admin/meals${id ? `/${id}` : ""}`,
      {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      },
    );

    if (!response.ok) {
      const result = await response.json();
      throw new Error(result.error || "Failed to save meal");
    }

    closeMealModal();
    loadMeals();
  } catch (error) {
    errorDiv.textContent = error.message;
    errorDiv.style.display = "block";
  }
}

// =====================
// ORDERS PAGE
// =====================

let allOrders = [];
let currentOrderId = null;

async function loadOrders() {
  const container = document.getElementById("orders-container");
  if (!container) return;

  try {
    const response = await fetch(`${API_URL}/admin/orders`, {
      credentials: "include",
    });

    if (!response.ok) throw new Error("Failed to load orders");

    const { orders } = await response.json();
    allOrders = orders;

    renderOrders(orders);
  } catch (error) {
    console.error("Load orders error:", error);
    container.innerHTML = '<p class="error-message">Failed to load orders</p>';
  }
}

function renderOrders(orders) {
  const container = document.getElementById("orders-container");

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
            <td>${order.items.length} item${order.items.length !== 1 ? "s" : ""}</td>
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
        `,
          )
          .join("")}
      </tbody>
    </table>
  `;
}

function filterOrders() {
  const status = document.getElementById("filter-status")?.value || "";
  const date = document.getElementById("filter-date")?.value || "";
  const search =
    document.getElementById("filter-search")?.value.toLowerCase() || "";

  let filtered = allOrders;

  if (status) {
    filtered = filtered.filter((o) => o.status === status);
  }

  if (date === "today") {
    const today = new Date().toDateString();
    filtered = filtered.filter(
      (o) => new Date(o.deliveryDate).toDateString() === today,
    );
  } else if (date === "week") {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    filtered = filtered.filter((o) => new Date(o.deliveryDate) >= weekAgo);
  } else if (date === "month") {
    const monthAgo = new Date();
    monthAgo.setMonth(monthAgo.getMonth() - 1);
    filtered = filtered.filter((o) => new Date(o.deliveryDate) >= monthAgo);
  }

  if (search) {
    filtered = filtered.filter(
      (o) =>
        o.id.toLowerCase().includes(search) ||
        `${o.user.firstName} ${o.user.lastName}`.toLowerCase().includes(search),
    );
  }

  renderOrders(filtered);
}

async function viewOrder(id) {
  currentOrderId = id;
  const modal = document.getElementById("order-modal");
  const details = document.getElementById("order-details");

  modal.classList.add("active");
  details.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

  try {
    const response = await fetch(`${API_URL}/admin/orders/${id}`, {
      credentials: "include",
    });

    if (!response.ok) throw new Error("Failed to load order");

    const { order } = await response.json();

    document.getElementById("order-status").value = order.status;

    const addressText = order.address
      ? `${order.address.street}, ${order.address.city}, ${order.address.state} ${order.address.zipCode}`
      : "No address";

    details.innerHTML = `
      <div class="order-details-info">
        <p><strong>Order ID:</strong> ${order.id}</p>
        <p><strong>Customer:</strong> ${order.user.firstName} ${order.user.lastName}</p>
        <p><strong>Email:</strong> ${order.user.email}</p>
        <p><strong>Delivery Address:</strong> ${addressText}</p>
        <p><strong>Delivery Date:</strong> ${formatDate(order.deliveryDate)}</p>
      </div>
      <h4 class="order-details-section-title">Meals</h4>
      <ul class="order-meals-list">
        ${order.items
          .map(
            (item) => `
          <li class="order-meal-item">
            <strong>${item.meal.name}</strong> x ${item.quantity}
            <div class="order-meal-meta">${item.meal.category} - ${item.meal.calories} cal</div>
          </li>
        `,
          )
          .join("")}
      </ul>
    `;
  } catch (error) {
    console.error("View order error:", error);
    details.innerHTML =
      '<p class="error-message">Failed to load order details</p>';
  }
}

function closeOrderModal() {
  document.getElementById("order-modal").classList.remove("active");
  currentOrderId = null;
}

async function updateOrderStatus() {
  if (!currentOrderId) return;

  const status = document.getElementById("order-status").value;
  const errorDiv = document.getElementById("order-error");

  try {
    const response = await fetch(`${API_URL}/admin/orders/${currentOrderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status }),
    });

    if (!response.ok) throw new Error("Failed to update order");

    closeOrderModal();
    loadOrders();
  } catch (error) {
    errorDiv.textContent = error.message;
    errorDiv.style.display = "block";
  }
}

// =====================
// USERS PAGE
// =====================

let allUsers = [];

async function loadUsers() {
  const container = document.getElementById("users-container");
  if (!container) return;

  try {
    const response = await fetch(`${API_URL}/admin/users`, {
      credentials: "include",
    });

    if (!response.ok) throw new Error("Failed to load users");

    const { users } = await response.json();
    allUsers = users;

    renderUsers(users);
  } catch (error) {
    console.error("Load users error:", error);
    container.innerHTML = '<p class="error-message">Failed to load users</p>';
  }
}

function renderUsers(users) {
  const container = document.getElementById("users-container");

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
          <th>Details</th>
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
              <button class="details-btn" onclick="viewUser('${user.id}')">
                <ion-icon name="person-outline"></ion-icon>
                <span>View Profile</span>
              </button>
            </td>
          </tr>
        `;
          })
          .join("")}
      </tbody>
    </table>
  `;
}

function filterUsers() {
  const subscription =
    document.getElementById("filter-subscription")?.value || "";
  const search =
    document.getElementById("filter-search")?.value.toLowerCase() || "";

  let filtered = allUsers;

  if (subscription === "active") {
    filtered = filtered.filter((u) => u.subscriptions[0]?.status === "active");
  } else if (subscription === "paused") {
    filtered = filtered.filter((u) => u.subscriptions[0]?.status === "paused");
  } else if (subscription === "cancelled") {
    filtered = filtered.filter(
      (u) => u.subscriptions[0]?.status === "cancelled",
    );
  } else if (subscription === "none") {
    filtered = filtered.filter((u) => u.subscriptions.length === 0);
  }

  if (search) {
    filtered = filtered.filter(
      (u) =>
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search),
    );
  }

  renderUsers(filtered);
}

async function viewUser(id) {
  const modal = document.getElementById("user-modal");
  const details = document.getElementById("user-details");

  modal.classList.add("active");
  details.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

  try {
    const response = await fetch(`${API_URL}/admin/users/${id}`, {
      credentials: "include",
    });

    if (!response.ok) throw new Error("Failed to load user");

    const { user } = await response.json();
    const sub = user.subscriptions[0];

    // Generate initials for avatar
    const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();

    // Calculate member duration
    const memberSince = new Date(user.createdAt);
    const now = new Date();
    const monthsDiff = (now.getFullYear() - memberSince.getFullYear()) * 12 + (now.getMonth() - memberSince.getMonth());
    const memberDuration = monthsDiff < 1 ? 'New member' : monthsDiff === 1 ? '1 month' : `${monthsDiff} months`;

    details.innerHTML = `
      <div class="user-profile-header">
        <div class="user-avatar">${initials}</div>
        <div class="user-identity">
          <h2 class="user-name">${user.firstName} ${user.lastName}</h2>
          <p class="user-email">${user.email}</p>
          <div class="user-meta">
            <span class="user-meta-item">
              <ion-icon name="calendar-outline"></ion-icon>
              Member for ${memberDuration}
            </span>
            ${user.phone ? `
            <span class="user-meta-item">
              <ion-icon name="call-outline"></ion-icon>
              ${user.phone}
            </span>
            ` : ''}
          </div>
        </div>
      </div>

      <div class="user-stats-row">
        <div class="user-stat">
          <span class="user-stat-value">${user.orders.length}</span>
          <span class="user-stat-label">Orders</span>
        </div>
        <div class="user-stat">
          <span class="user-stat-value">${sub ? sub.mealsPerWeek : 0}</span>
          <span class="user-stat-label">Meals/Week</span>
        </div>
        <div class="user-stat">
          <span class="user-stat-value">${formatDate(user.createdAt).split(',')[0]}</span>
          <span class="user-stat-label">Joined</span>
        </div>
      </div>

      <div class="user-section">
        <div class="user-section-header">
          <ion-icon name="card-outline"></ion-icon>
          <h3>Subscription</h3>
        </div>
        ${
          sub
            ? `
          <div class="subscription-card ${sub.status}">
            <div class="subscription-plan">
              <span class="plan-name">${sub.plan}</span>
              <span class="status-pill ${sub.status}">${sub.status}</span>
            </div>
            <div class="subscription-details">
              <div class="subscription-detail">
                <span class="detail-label">Meals per week</span>
                <span class="detail-value">${sub.mealsPerWeek}</span>
              </div>
              ${sub.currentPeriodEnd ? `
              <div class="subscription-detail">
                <span class="detail-label">Next renewal</span>
                <span class="detail-value">${formatDate(sub.currentPeriodEnd)}</span>
              </div>
              ` : ''}
            </div>
          </div>
        `
            : `
          <div class="no-subscription">
            <ion-icon name="leaf-outline"></ion-icon>
            <p>No active subscription</p>
          </div>
        `
        }
      </div>

      <div class="user-section">
        <div class="user-section-header">
          <ion-icon name="receipt-outline"></ion-icon>
          <h3>Recent Orders</h3>
        </div>
        ${
          user.orders.length > 0
            ? `
          <div class="orders-timeline">
            ${user.orders
              .slice(0, 5)
              .map(
                (order) => `
              <div class="order-timeline-item">
                <div class="order-date-badge">
                  <span class="order-day">${new Date(order.deliveryDate).getDate()}</span>
                  <span class="order-month">${new Date(order.deliveryDate).toLocaleString('en-US', { month: 'short' })}</span>
                </div>
                <div class="order-info">
                  <span class="order-id">#${order.id.slice(0, 8)}</span>
                  <span class="status-pill ${order.status}">${order.status}</span>
                </div>
              </div>
            `,
              )
              .join("")}
          </div>
        `
            : `
          <div class="no-orders">
            <ion-icon name="bag-outline"></ion-icon>
            <p>No orders yet</p>
          </div>
        `
        }
      </div>
    `;
  } catch (error) {
    console.error("View user error:", error);
    details.innerHTML =
      '<p class="error-message">Failed to load user details</p>';
  }
}

function closeUserModal() {
  document.getElementById("user-modal").classList.remove("active");
}

// =====================
// INITIALIZATION
// =====================

document.addEventListener("DOMContentLoaded", async () => {
  const user = await checkAdminAuth();
  if (!user) return;

  setupLogout();

  // Determine which page we're on and load appropriate data
  const path = window.location.pathname;

  if (path.includes("dashboard")) {
    loadDashboard();
  } else if (path.includes("meals")) {
    loadMeals();
    setupMealsPage();
  } else if (path.includes("orders")) {
    loadOrders();
    setupOrdersPage();
  } else if (path.includes("users")) {
    loadUsers();
    setupUsersPage();
  }
});

function setupMealsPage() {
  // Add meal button
  const addBtn = document.getElementById("add-meal-btn");
  if (addBtn) {
    addBtn.addEventListener("click", () => openMealModal());
  }

  // Modal controls
  document
    .getElementById("meal-modal-close")
    ?.addEventListener("click", closeMealModal);
  document
    .getElementById("meal-cancel")
    ?.addEventListener("click", closeMealModal);
  document.getElementById("meal-form")?.addEventListener("submit", saveMeal);

  // Delete modal
  document
    .getElementById("delete-modal-close")
    ?.addEventListener("click", closeDeleteModal);
  document
    .getElementById("delete-modal-no")
    ?.addEventListener("click", closeDeleteModal);
  document
    .getElementById("delete-modal-yes")
    ?.addEventListener("click", deleteMeal);

  // Category accordion
  const categoryToggle = document.getElementById("category-toggle");
  if (categoryToggle) {
    categoryToggle.addEventListener("click", toggleCategoryAccordion);
  }

  // Category checkboxes
  const categoryCheckboxes = document.querySelectorAll(
    'input[name="meal-category"]',
  );
  categoryCheckboxes.forEach((cb) => {
    cb.addEventListener("change", updateCategoryDisplay);
  });

  // Tags input
  const tagsInput = document.getElementById("tags-input");
  if (tagsInput) {
    tagsInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addTag(tagsInput.value.trim());
        tagsInput.value = "";
      }
    });
  }

  // Filters
  document
    .getElementById("filter-category")
    ?.addEventListener("change", filterMeals);
  document
    .getElementById("filter-status")
    ?.addEventListener("change", filterMeals);
  document
    .getElementById("filter-search")
    ?.addEventListener("input", filterMeals);
}

function setupOrdersPage() {
  // Modal controls
  document
    .getElementById("order-modal-close")
    ?.addEventListener("click", closeOrderModal);
  document
    .getElementById("order-cancel")
    ?.addEventListener("click", closeOrderModal);
  document
    .getElementById("order-save")
    ?.addEventListener("click", updateOrderStatus);

  // Filters
  document
    .getElementById("filter-status")
    ?.addEventListener("change", filterOrders);
  document
    .getElementById("filter-date")
    ?.addEventListener("change", filterOrders);
  document
    .getElementById("filter-search")
    ?.addEventListener("input", filterOrders);
}

function setupUsersPage() {
  // Modal controls
  document
    .getElementById("user-modal-close")
    ?.addEventListener("click", closeUserModal);

  // Close modal on overlay click
  const modal = document.getElementById("user-modal");
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeUserModal();
  });

  // Filters
  document
    .getElementById("filter-subscription")
    ?.addEventListener("change", filterUsers);
  document
    .getElementById("filter-search")
    ?.addEventListener("input", filterUsers);
}
