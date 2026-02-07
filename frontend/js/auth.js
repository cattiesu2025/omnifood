// API Base URL - change this if your backend runs on a different port
const API_URL = "http://localhost:3001/api/v1";

// Login form handler
const loginForm = document.getElementById("login-form");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const errorDiv = document.getElementById("error-message");
    const submitBtn = loginForm.querySelector('button[type="submit"]');

    // Disable button during request
    submitBtn.disabled = true;
    submitBtn.textContent = "Signing in...";
    errorDiv.style.display = "none";

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include", // Important for cookies
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed");
      }

      // Store user info in localStorage
      localStorage.setItem("user", JSON.stringify(data.user));

      // Redirect based on role
      if (data.user.role === "admin") {
        window.location.href = "admin/dashboard.html";
      } else {
        window.location.href = "account/orders.html";
      }
    } catch (error) {
      errorDiv.textContent = error.message;
      errorDiv.style.display = "block";
      submitBtn.disabled = false;
      submitBtn.textContent = "Sign in";
    }
  });
}

// Register form handler
const registerForm = document.getElementById("register-form");
if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("name").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const errorDiv = document.getElementById("error-message");
    const successDiv = document.getElementById("success-message");
    const submitBtn = registerForm.querySelector('button[type="submit"]');

    // Reset messages
    errorDiv.style.display = "none";
    successDiv.style.display = "none";

    // Validate passwords match
    if (password !== confirmPassword) {
      errorDiv.textContent = "Passwords do not match";
      errorDiv.style.display = "block";
      return;
    }

    // Disable button during request
    submitBtn.disabled = true;
    submitBtn.textContent = "Creating account...";

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Registration failed");
      }

      // Show success message
      successDiv.textContent =
        "Account created successfully! Redirecting to login...";
      successDiv.style.display = "block";

      // Redirect to login page after 2 seconds
      setTimeout(() => {
        window.location.href = "login.html";
      }, 2000);
    } catch (error) {
      errorDiv.textContent = error.message;
      errorDiv.style.display = "block";
      submitBtn.disabled = false;
      submitBtn.textContent = "Create account";
    }
  });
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

  // Clear local storage
  localStorage.removeItem("user");

  // Redirect to home
  window.location.href = "index.html";
}

// Check if user is logged in and update navigation
function updateNavigation() {
  const user = JSON.parse(localStorage.getItem("user"));
  const navList = document.querySelector(".main-nav-list");

  if (user && navList) {
    // Find login and register links
    const loginLink = navList.querySelector('a[href="login.html"]');
    const registerLink = navList.querySelector('a[href="register.html"]');

    if (loginLink) {
      // Replace login link with My Account link
      const dashboardUrl =
        user.role === "admin" ? "admin/dashboard.html" : "account/orders.html";
      loginLink.textContent = "My Account";
      loginLink.href = dashboardUrl;
    }

    if (registerLink) {
      // Replace register link with logout button
      registerLink.textContent = "Logout";
      registerLink.href = "#";
      registerLink.classList.remove("nav-cta");
      registerLink.addEventListener("click", (e) => {
        e.preventDefault();
        logout();
      });
    }
  }
}

// CTA form handler (index.html)
const ctaForm = document.querySelector(".cta-form");
if (ctaForm) {
  ctaForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const fullName = document.getElementById("full-name").value;
    const email = document.getElementById("email").value;

    // Redirect to register with prefilled data
    const params = new URLSearchParams({ name: fullName, email: email });
    window.location.href = `register.html?${params.toString()}`;
  });
}

// Prefill register form from query params
function prefillRegisterForm() {
  const registerForm = document.getElementById("register-form");
  if (!registerForm) return;

  const params = new URLSearchParams(window.location.search);
  const name = params.get("name");
  const email = params.get("email");

  if (name) {
    document.getElementById("name").value = name;
  }
  if (email) {
    document.getElementById("email").value = email;
  }
}

// Run on page load
document.addEventListener("DOMContentLoaded", () => {
  updateNavigation();
  prefillRegisterForm();
});
