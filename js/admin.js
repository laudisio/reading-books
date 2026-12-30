const {
  apiBaseUrl,
  endpoints,
  cognitoDomain,
  clientId,
  redirectUri,
  logoutUri,
  scopes
} = window.APP_CONFIG;

const bookForm = document.getElementById("bookForm");
const adminFeedback = document.getElementById("adminFeedback");
const adminTableBody = document.getElementById("adminTableBody");
const adminEmptyState = document.getElementById("adminEmptyState");
const reloadAdminBtn = document.getElementById("reloadAdmin");

const STORAGE_KEYS = {
  accessToken: "books_access_token",
  idToken: "books_id_token",
  refreshToken: "books_refresh_token",
  codeVerifier: "books_pkce_code_verifier"
};

function showAdminFeedback(message, type = "success") {
  if (!adminFeedback) return;
  adminFeedback.textContent = message;
  adminFeedback.className = `feedback ${type}`;
  adminFeedback.classList.remove("hidden");
}

function clearAdminFeedback() {
  if (!adminFeedback) return;
  adminFeedback.textContent = "";
  adminFeedback.className = "feedback hidden";
}

function setLoggedInUi(isLoggedIn) {
  const loginBtn = document.getElementById("loginBtn");
  const logoutBtn = document.getElementById("logoutBtn");
  const authStatus = document.getElementById("authStatus");

  if (loginBtn) loginBtn.style.display = isLoggedIn ? "none" : "inline-flex";
  if (logoutBtn) logoutBtn.style.display = isLoggedIn ? "inline-flex" : "none";
  if (authStatus) {
    authStatus.textContent = isLoggedIn ? "Logged in" : "Not logged in";
    authStatus.classList.toggle("is-logged-in", isLoggedIn);
  }
}

function renderAdminTable(books) {
  if (!adminTableBody || !adminEmptyState) return;

  const adminResultsInfo = document.getElementById("adminResultsInfo");
  adminTableBody.innerHTML = "";

  if (!Array.isArray(books) || books.length === 0) {
    adminEmptyState.classList.remove("hidden");
    if (adminResultsInfo) adminResultsInfo.textContent = "0 book(s) saved";
    return;
  }

  adminEmptyState.classList.add("hidden");
  if (adminResultsInfo) {
    adminResultsInfo.textContent = `${books.length} book(s) saved`;
  }

  books.sort((a, b) => {
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  books.forEach((book) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="book-title-cell"><span class="mobile-sr-label">Book: </span>${escapeHtml(book.title ?? "-")}</td>
      <td class="book-author-cell"><span class="mobile-sr-label">Author: </span>${escapeHtml(book.author ?? "-")}</td>
      <td class="book-year-cell"><span class="mobile-sr-label">Read year: </span><span class="badge">${escapeHtml(String(book.readYear ?? "-"))}</span></td>
    `;
    adminTableBody.appendChild(tr);
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getAccessToken() {
  return localStorage.getItem(STORAGE_KEYS.accessToken);
}

function getIdToken() {
  return localStorage.getItem(STORAGE_KEYS.idToken);
}

function isAuthenticated() {
  return Boolean(getAccessToken());
}

function clearAuthStorage() {
  localStorage.removeItem(STORAGE_KEYS.accessToken);
  localStorage.removeItem(STORAGE_KEYS.idToken);
  localStorage.removeItem(STORAGE_KEYS.refreshToken);
  localStorage.removeItem(STORAGE_KEYS.codeVerifier);
}

function generateRandomString(length = 64) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
  const randomValues = new Uint8Array(length);
  window.crypto.getRandomValues(randomValues);

  let result = "";
  for (let i = 0; i < randomValues.length; i += 1) {
    result += chars[randomValues[i] % chars.length];
  }
  return result;
}

function base64UrlEncode(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function sha256(text) {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  return window.crypto.subtle.digest("SHA-256", data);
}

async function generatePkcePair() {
  const codeVerifier = generateRandomString(96);
  const hashed = await sha256(codeVerifier);
  const codeChallenge = base64UrlEncode(hashed);

  return { codeVerifier, codeChallenge };
}

async function login() {
  clearAdminFeedback();

  try {
    const { codeVerifier, codeChallenge } = await generatePkcePair();
    localStorage.setItem(STORAGE_KEYS.codeVerifier, codeVerifier);

    const url =
      `${cognitoDomain}/login` +
      `?client_id=${encodeURIComponent(clientId)}` +
      `&response_type=code` +
      `&scope=${encodeURIComponent(scopes)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&code_challenge_method=S256` +
      `&code_challenge=${encodeURIComponent(codeChallenge)}`;

    window.location.href = url;
  } catch (error) {
    console.error("Login error:", error);
    showAdminFeedback("Could not start login flow.", "error");
  }
}

function logout() {
  clearAuthStorage();
  setLoggedInUi(false);

  const url =
    `${cognitoDomain}/logout` +
    `?client_id=${encodeURIComponent(clientId)}` +
    `&logout_uri=${encodeURIComponent(logoutUri)}`;

  window.location.href = url;
}

function getCodeFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get("code");
}

function removeCodeFromUrl() {
  const cleanUrl = `${window.location.origin}${window.location.pathname}`;
  window.history.replaceState({}, document.title, cleanUrl);
}

async function exchangeCodeForTokens(code) {
  const codeVerifier = localStorage.getItem(STORAGE_KEYS.codeVerifier);

  if (!codeVerifier) {
    throw new Error("PKCE code verifier not found. Please click Login again.");
  }

  const tokenUrl = `${cognitoDomain}/oauth2/token`;

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: clientId,
    code,
    redirect_uri: redirectUri,
    code_verifier: codeVerifier
  });

  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: body.toString()
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = data.error_description || data.error || `Token exchange failed. Status ${response.status}`;
    throw new Error(message);
  }

  localStorage.setItem(STORAGE_KEYS.accessToken, data.access_token || "");
  localStorage.setItem(STORAGE_KEYS.idToken, data.id_token || "");
  if (data.refresh_token) {
    localStorage.setItem(STORAGE_KEYS.refreshToken, data.refresh_token);
  }

  localStorage.removeItem(STORAGE_KEYS.codeVerifier);
  removeCodeFromUrl();
}

async function handleAuthCallbackIfPresent() {
  const code = getCodeFromUrl();
  if (!code) return;

  showAdminFeedback("Completing login...", "success");
  await exchangeCodeForTokens(code);
  showAdminFeedback("Login completed successfully.", "success");
}

async function loadAdminBooks() {
  try {
    const response = await fetch(`${apiBaseUrl}${endpoints.books}`);

    if (!response.ok) {
      throw new Error(`Failed to fetch books. Status ${response.status}`);
    }

    const data = await response.json();
    const books = Array.isArray(data) ? data : data.items ?? [];
    renderAdminTable(books);
  } catch (error) {
    if (adminEmptyState) adminEmptyState.classList.remove("hidden");
    console.error("Error loading books:", error);
  }
}

async function createBook(book) {
  const token = getAccessToken();

  if (!token) {
    throw new Error("You are not authenticated. Please log in first.");
  }

  const response = await fetch(`${apiBaseUrl}${endpoints.books}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify(book)
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = data.message || `Failed to save. Status ${response.status}`;
    throw new Error(message);
  }

  return data;
}

if (bookForm) {
  bookForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearAdminFeedback();

    const payload = {
      title: document.getElementById("title").value.trim(),
      author: document.getElementById("author").value.trim(),
      readYear: Number(document.getElementById("readYear").value)
    };

    if (!payload.title || !payload.author || !payload.readYear) {
      showAdminFeedback("Please fill in title, author, and read year.", "error");
      return;
    }

    try {
      await createBook(payload);
      showAdminFeedback("Book saved successfully to your AWS database.", "success");
      bookForm.reset();
      await loadAdminBooks();
    } catch (error) {
      console.error("Error saving book:", error);
      showAdminFeedback(error.message || "Could not save the book.", "error");
    }
  });
}

if (reloadAdminBtn) {
  reloadAdminBtn.addEventListener("click", loadAdminBooks);
}

window.login = login;
window.logout = logout;

document.addEventListener("DOMContentLoaded", async () => {
  try {
    await handleAuthCallbackIfPresent();
  } catch (error) {
    console.error("Auth callback error:", error);
    showAdminFeedback(error.message || "Login failed.", "error");
  }

  setLoggedInUi(isAuthenticated());
  await loadAdminBooks();

  if (!isAuthenticated()) {
    showAdminFeedback("You are not logged in. Click Login to access admin actions.", "error");
  }
});