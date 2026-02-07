// DOM Elements
const planSelection = document.getElementById('plan-selection');
const checkoutSuccess = document.getElementById('checkout-success');
const checkoutCanceled = document.getElementById('checkout-canceled');
const checkoutError = document.getElementById('checkout-error');
const checkoutLoading = document.getElementById('checkout-loading');
const checkoutBtns = document.querySelectorAll('.checkout-btn');
const tryAgainBtn = document.getElementById('try-again-btn');

// Check URL params for success/canceled
function handleUrlParams() {
  const params = new URLSearchParams(window.location.search);

  if (params.get('success') === 'true') {
    planSelection.style.display = 'none';
    checkoutSuccess.style.display = 'block';
    // Clear URL params
    window.history.replaceState({}, document.title, window.location.pathname);
  } else if (params.get('canceled') === 'true') {
    planSelection.style.display = 'none';
    checkoutCanceled.style.display = 'block';
    // Clear URL params
    window.history.replaceState({}, document.title, window.location.pathname);
  }
}

// Check if user is logged in
async function checkAuth() {
  try {
    const response = await fetch(`${API_URL}/auth/me`, {
      credentials: 'include',
    });
    return response.ok;
  } catch (error) {
    return false;
  }
}

// Create checkout session
async function createCheckout(plan) {
  checkoutError.style.display = 'none';
  checkoutLoading.style.display = 'flex';

  // Disable all buttons
  checkoutBtns.forEach((btn) => (btn.disabled = true));

  try {
    // Check if user is logged in
    const isLoggedIn = await checkAuth();
    if (!isLoggedIn) {
      // Redirect to login with return URL
      window.location.href = `login.html?redirect=${encodeURIComponent(window.location.href)}`;
      return;
    }

    const response = await fetch(`${API_URL}/subscriptions/checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ plan }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to create checkout session');
    }

    // Check if this is a mock/direct subscription (no Stripe redirect needed)
    if (data.sessionId && data.sessionId.startsWith('mock_')) {
      // Show success directly - subscription was created
      checkoutLoading.style.display = 'none';
      planSelection.style.display = 'none';
      checkoutSuccess.style.display = 'block';
    } else if (data.url) {
      // Redirect to Stripe checkout
      window.location.href = data.url;
    } else {
      throw new Error('No checkout URL received');
    }
  } catch (error) {
    checkoutError.textContent = error.message;
    checkoutError.style.display = 'block';
    checkoutLoading.style.display = 'none';
    checkoutBtns.forEach((btn) => (btn.disabled = false));
  }
}

// Event listeners
checkoutBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const plan = btn.dataset.plan;
    createCheckout(plan);
  });
});

if (tryAgainBtn) {
  tryAgainBtn.addEventListener('click', () => {
    checkoutCanceled.style.display = 'none';
    planSelection.style.display = 'block';
  });
}

// Initialize
document.addEventListener('DOMContentLoaded', handleUrlParams);
