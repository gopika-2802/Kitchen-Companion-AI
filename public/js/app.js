import { onUserChange, getCurrentUser, isAuthed, doLogout } from "./auth.js";
import {
  saveRecipe, unsaveRecipe, favoriteRecipe, unfavoriteRecipe,
  getSavedRecipes, getFavoriteRecipes, isSaved, isFavorited,
} from "./recipeStore.js";

// ---------- State ----------
let currentUser = null;
let lastRecipes = [];

// ---------- Router ----------
const routes = {
  "": renderHome,
  "#home": renderHome,
  "#generate": renderGenerate,
  "#recipe": renderFullRecipe,
  "#login": renderLogin,
  "#signup": renderSignup,
  "#profile": renderProfile,
  "#saved": renderSaved,
  "#favorites": renderFavorites,
  "#help": renderHelp,
  "#dish": renderDishSearch,
};

function router() {
  const hash = location.hash.split("?")[0] || "";
  const view = routes[hash] || renderHome;
  view();
  renderNavbar();
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", router);

// ---------- Theme ----------
function initTheme() {
  const saved = localStorage.getItem("kc_theme") || "light";
  document.documentElement.setAttribute("data-theme", saved);
}
function toggleTheme() {
  const cur = document.documentElement.getAttribute("data-theme");
  const next = cur === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("kc_theme", next);
}
initTheme();

// ---------- Toast ----------
export function toast(msg, type = "") {
  const root = document.getElementById("toast-root");
  const el = document.createElement("div");
  el.className = "toast " + type;
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// ---------- Modal ----------
export function showModal(title, body, actions = []) {
  const root = document.getElementById("modal-root");
  root.innerHTML = "";
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal-card glass">
      <h3>${title}</h3>
      <p>${body}</p>
      <div class="modal-actions"></div>
    </div>`;
  const actionsEl = overlay.querySelector(".modal-actions");
  actions.forEach((a) => {
    const btn = document.createElement("button");
    btn.className = "btn " + (a.primary ? "btn-primary" : "btn-ghost");
    btn.textContent = a.label;
    btn.onclick = () => { root.innerHTML = ""; if (a.onClick) a.onClick(); };
    actionsEl.appendChild(btn);
  });
  overlay.addEventListener("click", (e) => { if (e.target === overlay) root.innerHTML = ""; });
  root.appendChild(overlay);
}

function guestLock() {
  showModal(
    "Login Required",
    "Please Login or Signup to view the complete recipe.",
    [
      { label: "Login", primary: true, onClick: () => (location.hash = "#login") },
      { label: "Signup", onClick: () => (location.hash = "#signup") },
      { label: "Cancel" },
    ]
  );
}

// ---------- Navbar ----------
function renderNavbar() {
  const nav = document.getElementById("navbar");
  const user = getCurrentUser();
  const authed = !!user;
  const initial = user?.displayName?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "G";

  nav.innerHTML = `
    <nav class="navbar">
      <a class="nav-brand" href="#home"><i class="fa-solid fa-utensils"></i> Kitchen Companion</a>
      <button class="nav-toggle" id="navToggle"><i class="fa-solid fa-bars"></i></button>
      <div class="nav-links" id="navLinks">
        <a class="nav-link" href="#home">Home</a>
        <a class="nav-link" href="#generate">Generate</a>
        <a class="nav-link" href="#help">Help & Guide</a>
        <button class="nav-link" id="themeToggle" title="Toggle theme"><i class="fa-solid fa-moon"></i></button>
        ${authed ? `
          <div class="profile-wrap">
            <button class="profile-btn" id="profileBtn">
              <span class="avatar">${initial}</span>
              <span>${user?.displayName || "Profile"}</span>
              <i class="fa-solid fa-chevron-down" style="font-size:0.7rem"></i>
            </button>
            <div class="dropdown" id="profileDropdown">
              <button class="dropdown-item" data-route="#profile"><i class="fa-solid fa-user"></i> My Profile</button>
              <button class="dropdown-item" data-route="#saved"><i class="fa-solid fa-bookmark"></i> Saved Recipes</button>
              <button class="dropdown-item" data-route="#favorites"><i class="fa-solid fa-heart"></i> Favorite Recipes</button>
              <button class="dropdown-item danger" id="logoutBtn"><i class="fa-solid fa-right-from-bracket"></i> Logout</button>
            </div>
          </div>
        ` : `
          <a class="nav-link" href="#login">Login</a>
          <a class="btn btn-primary btn-sm" href="#signup">Signup</a>
        `}
      </div>
    </nav>`;

  // Wire up
  document.getElementById("navToggle")?.addEventListener("click", () => {
    document.getElementById("navLinks").classList.toggle("open");
  });
  document.getElementById("themeToggle")?.addEventListener("click", toggleTheme);
  document.getElementById("profileBtn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    document.getElementById("profileDropdown").classList.toggle("open");
  });
  document.addEventListener("click", () => {
    document.getElementById("profileDropdown")?.classList.remove("open");
  }, { once: true });
  document.querySelectorAll(".dropdown-item[data-route]").forEach((b) => {
    b.addEventListener("click", () => { location.hash = b.dataset.route; });
  });
  document.getElementById("logoutBtn")?.addEventListener("click", async () => {
    await doLogout();
    toast("Logged out successfully", "success");
    location.hash = "#home";
  });
}

// ---------- Home ----------
function renderHome() {
  const authed = isAuthed();
  const view = document.getElementById("view");
  view.innerHTML = `
    <section class="hero">
      <div class="hero-content">
        <h1>Welcome to Kitchen Companion AI</h1>
        <p>Turn the ingredients you have into delicious AI-powered recipes.</p>
        <div class="hero-buttons">
  <a class="btn btn-primary" href="#generate">
    <i class="fa-solid fa-wand-magic-sparkles"></i> Generate Recipes
  </a>
  <a class="btn btn-outline" href="#dish">
    <i class="fa-solid fa-utensils"></i> Search by Dish Name
  </a>

  ${
    !authed
      ? `
        <a class="btn btn-ghost" href="#login">Login</a>
        <a class="btn btn-outline" href="#signup">Signup</a>
      `
      : ""
  }
</div>
      </div>
    </section>

    <section class="section">
      <h2 class="section-title">How It Works</h2>
      <p class="section-sub">Three simple steps to your next meal</p>
      <div class="recipe-grid">
        <div class="glass" style="padding:32px;text-align:center">
          <i class="fa-solid fa-basket-shopping" style="font-size:2.5rem;color:var(--primary-500)"></i>
          <h3 style="margin-top:16px">1. Enter Ingredients</h3>
          <p style="color:var(--text-muted);margin-top:8px">List what you have in your kitchen.</p>
        </div>
        <div class="glass" style="padding:32px;text-align:center">
          <i class="fa-solid fa-microchip" style="font-size:2.5rem;color:var(--primary-500)"></i>
          <h3 style="margin-top:16px">2. AI Generates Recipes</h3>
          <p style="color:var(--text-muted);margin-top:8px">Groq AI creates tailored recipes.</p>
        </div>
        <div class="glass" style="padding:32px;text-align:center">
          <i class="fa-solid fa-bowl-food" style="font-size:2.5rem;color:var(--primary-500)"></i>
          <h3 style="margin-top:16px">3. Cook & Enjoy</h3>
          <p style="color:var(--text-muted);margin-top:8px">Follow steps, save favorites.</p>
        </div>
      </div>
    </section>

    <section class="section">
      <h2 class="section-title">Features</h2>
      <p class="section-sub">Everything you need to cook smarter</p>
      <div class="recipe-grid">
        ${featureCard("fa-wand-magic-sparkles", "AI Recipe Generation", "Get multiple recipes from your ingredients instantly.")}
        ${featureCard("fa-heart", "Save & Favorite", "Keep your favorite recipes in one place.")}
        ${featureCard("fa-dice", "Random Recipe", "Surprise yourself with a random suggestion.")}
        ${featureCard("fa-moon", "Dark Mode", "Easy on the eyes, day or night.")}
        ${featureCard("fa-chart-line", "Nutrition Facts", "Calories, protein, carbs and fat for every recipe.")}
        ${featureCard("fa-lightbulb", "AI Cooking Tips", "Smart tips and missing ingredient suggestions.")}
      </div>
    </section>
  `;
}

function featureCard(icon, title, desc) {
  return `<div class="glass" style="padding:28px">
    <i class="fa-solid ${icon}" style="font-size:2rem;color:var(--primary-500)"></i>
    <h3 style="margin-top:14px;font-size:1.2rem">${title}</h3>
    <p style="color:var(--text-muted);margin-top:8px;font-size:0.92rem">${desc}</p>
  </div>`;
}

// ---------- Generate ----------
function renderGenerate() {
  const view = document.getElementById("view");
  view.innerHTML = `
    <section class="section">
      <div class="glass input-card fade-up">
        <h2>What's in your kitchen?</h2>
        <p>Enter the ingredients you have, separated by commas.</p>
        <textarea class="ingredient-input" id="ingredientInput" rows="3" placeholder="e.g. chicken, rice, garlic, tomato, onion"></textarea>
        <div class="prefs-row">
          <select id="dietSelect">
            <option value="">Any diet</option>
            <option value="vegetarian">Vegetarian</option>
            <option value="vegan">Vegan</option>
            <option value="gluten-free">Gluten-Free</option>
            <option value="keto">Keto</option>
          </select>
          <select id="servingsSelect">
            <option value="2">2 servings</option>
            <option value="4">4 servings</option>
            <option value="6">6 servings</option>
          </select>
        </div>
        <button class="btn btn-primary generate-btn" id="generateBtn"><i class="fa-solid fa-wand-magic-sparkles"></i> Generate Recipes</button>
        <button class="btn btn-outline generate-btn" id="randomBtn" style="margin-top:10px"><i class="fa-solid fa-dice"></i> Random Recipe</button>
      </div>
      <div id="results"></div>
    </section>`;

  document.getElementById("generateBtn").addEventListener("click", handleGenerate);
  document.getElementById("randomBtn").addEventListener("click", handleRandom);
}
function renderDishSearch() {

  const view = document.getElementById("view");

  view.innerHTML = `
    <section class="section">

      <div class="glass input-card fade-up">

        <h2>Search Any Dish</h2>

        <p>Enter a dish name to get complete recipe details.</p>

        <input
          type="text"
          id="dishInput"
          class="ingredient-input"
          placeholder="e.g.Dish Name Like Chicken Biryani">
          <label>Number of Servings</label>

        <input
          type="number"
          id="dishServings"
          min="1"
          value="2"
          placeholder="Enter number of servings(3)"
        />

        <button
          class="btn btn-primary generate-btn"
          id="dishBtn">

          <i class="fa-solid fa-magnifying-glass"></i>
          Get Recipe Details

        </button>

      </div>

      <div id="dishResults"></div>

    </section>
  `;

  document
    .getElementById("dishBtn")
    .addEventListener("click", handleDishSearch);

}
async function handleDishSearch() {

  const dish = document.getElementById("dishInput").value.trim();
  const servings = parseInt(document.getElementById("dishServings").value) || 2;
  if (!dish) {
    toast("Please enter a dish name", "error");
    return;
  }

  const results = document.getElementById("dishResults");

  results.innerHTML = `
    <div class="loader">
      <div class="spinner"></div>
      <p>AI is preparing recipe details...</p>
    </div>
  `;

  try {

    const res = await fetch("/api/dish", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        dishName: dish,
        servings: servings
      })
    });

    const data = await res.json();

    if (!res.ok)
      throw new Error(data.error);

    currentRecipe = data.recipe;

    location.hash = "#recipe";

  } catch (err) {

    results.innerHTML = `
      <div class="empty-state">
        <p>${err.message}</p>
      </div>
    `;

  }

}
async function handleGenerate() {
  const input = document.getElementById("ingredientInput").value.trim();
  if (!input) { toast("Please enter ingredients first", "error"); return; }
  const diet = document.getElementById("dietSelect").value;
  const servings = document.getElementById("servingsSelect").value;
  await fetchAndRender(input, { diet, servings });
}

async function handleRandom() {
  const randomIngredients = ["pasta", "tomato", "garlic", "basil", "olive oil", "cheese", "chicken", "rice", "onion", "pepper", "egg", "flour", "milk", "potato", "carrot", "broccoli", "mushroom", "spinach", "lemon", "butter"];
  const picked = [...randomIngredients].sort(() => Math.random() - 0.5).slice(0, 5).join(", ");
  document.getElementById("ingredientInput").value = picked;
  await fetchAndRender(picked, {});
}

async function fetchAndRender(ingredients, prefs) {
  const results = document.getElementById("results");
  results.innerHTML = `<div class="loader"><div class="spinner"></div><p>AI is cooking up recipes...</p></div>`;
  try {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ingredients, preferences: prefs }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    lastRecipes = data.recipes || [];
    renderRecipeCards(lastRecipes, results);
  } catch (err) {
    results.innerHTML = `<div class="empty-state"><i class="fa-solid fa-triangle-exclamation"></i><p>Failed to generate recipes. ${err.message}</p></div>`;
  }
}

function renderRecipeCards(recipes, container) {
  if (!recipes.length) {
    container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-utensils"></i><p>No recipes found. Try different ingredients.</p></div>`;
    return;
  }
  container.innerHTML = `<div class="recipe-grid">${recipes.map((r, i) => recipeCardHTML(r, i)).join("")}</div>`;
  container.querySelectorAll("[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = parseInt(btn.dataset.view, 10);
      const recipe = recipes[idx];
      if (!isAuthed()) { guestLock(); return; }
      openFullRecipe(recipe);
    });
  });
  container.querySelectorAll("[data-save]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!isAuthed()) { guestLock(); return; }
      const idx = parseInt(btn.dataset.save, 10);
      const recipe = recipes[idx];
      const saved = await isSaved(recipe.name);
      if (saved) { await unsaveRecipe(recipe.name); toast("Recipe removed", "success"); }
      else { await saveRecipe(recipe); toast("Recipe saved!", "success"); }
    });
  });
  container.querySelectorAll("[data-fav]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!isAuthed()) { guestLock(); return; }
      const idx = parseInt(btn.dataset.fav, 10);
      const recipe = recipes[idx];
      const fav = await isFavorited(recipe.name);
      if (fav) { await unfavoriteRecipe(recipe.name); toast("Removed from favorites", "success"); }
      else { await favoriteRecipe(recipe); toast("Added to favorites!", "success"); }
    });
  });
}

function recipeCardHTML(r, i) {
  const diffClass = r.difficulty?.toLowerCase().includes("easy") ? "badge-easy" : r.difficulty?.toLowerCase().includes("hard") ? "badge-hard" : "badge-medium";
  const stars = "★".repeat(r.healthRating || 3) + "☆".repeat(5 - (r.healthRating || 3));
  return `
    <div class="glass recipe-card fade-up">
      <div class="recipe-card-img"><i class="fa-solid fa-utensils"></i></div>
      <div class="recipe-card-body">
        <h3>${r.name}</h3>
        <span class="badge ${diffClass}">${r.difficulty || "Medium"}</span>
        <div class="recipe-meta">
          <span><i class="fa-regular fa-clock"></i> Cook: ${r.cookTime || "—"}</span>
          <span><i class="fa-solid fa-fire"></i> ${r.calories || "—"} cal</span>
        </div>
        <div class="recipe-meta">
          <span><i class="fa-solid fa-stopwatch"></i> Prep: ${r.prepTime || "—"}</span>
        </div>
        <p class="nutrition-summary">Protein ${r.nutrition?.protein || "—"}g · Carbs ${r.nutrition?.carbs || "—"}g · Fat ${r.nutrition?.fat || "—"}g</p>
        <div class="health-stars">${stars}</div>
        <div class="recipe-card-actions">
          <button class="btn btn-primary btn-sm" data-view="${i}">View Recipe</button>
          <button class="btn btn-ghost btn-sm" data-save="${i}" title="Save"><i class="fa-solid fa-bookmark"></i></button>
          <button class="btn btn-ghost btn-sm" data-fav="${i}" title="Favorite"><i class="fa-solid fa-heart"></i></button>
        </div>
      </div>
    </div>`;
}

// ---------- Full Recipe ----------
let currentRecipe = null;

function openFullRecipe(recipe) {
  currentRecipe = recipe;
  location.hash = "#recipe";
}

function renderFullRecipe() {
  if (!currentRecipe) {
    document.getElementById("view").innerHTML = `<div class="empty-state"><i class="fa-solid fa-utensils"></i><p>No recipe selected. <a href="#generate" style="color:var(--primary-600)">Generate one</a>.</p></div>`;
    return;
  }
  const r = currentRecipe;
  const diffClass = r.difficulty?.toLowerCase().includes("easy") ? "badge-easy" : r.difficulty?.toLowerCase().includes("hard") ? "badge-hard" : "badge-medium";
  const view = document.getElementById("view");
  view.innerHTML = `
    <section class="full-recipe fade-up">
      <button class="btn btn-ghost btn-sm" onclick="history.back()" style="margin-bottom:20px"><i class="fa-solid fa-arrow-left"></i> Back</button>
      <h1>${r.name}</h1>
      <span class="badge ${diffClass}">${r.difficulty || "Medium"}</span>
      <div class="meta-grid">
        <div class="glass meta-box"><div class="label">Prep Time</div><div class="value">${r.prepTime || "—"}</div></div>
        <div class="glass meta-box"><div class="label">Cook Time</div><div class="value">${r.cookTime || "—"}</div></div>
        <div class="glass meta-box"><div class="label">Calories</div><div class="value">${r.calories || "—"}</div></div>
        <div class="glass meta-box"><div class="label">Health Rating</div><div class="value">${"★".repeat(r.healthRating || 3)}</div></div>
      </div>

      <div class="section-block">
        <h2>Ingredients</h2>
        <ul class="ingredient-list">
          ${(r.ingredients || []).map((ing) => `<li><i class="fa-solid fa-circle-check" style="color:var(--primary-500)"></i> ${ing}</li>`).join("")}
        </ul>
      </div>

      <div class="section-block">
        <h2>Nutrition Facts</h2>
        <div class="nutrition-grid">
          <div class="glass"><div class="label">Protein</div><div class="value">${r.nutrition?.protein || "—"}g</div></div>
          <div class="glass"><div class="label">Carbohydrates</div><div class="value">${r.nutrition?.carbs || "—"}g</div></div>
          <div class="glass"><div class="label">Fat</div><div class="value">${r.nutrition?.fat || "—"}g</div></div>
        </div>
      </div>

      <div class="section-block">
        <h2>Cooking Steps</h2>
        <ol class="steps-list">
          ${(r.steps || []).map((s) => `<li>${s}</li>`).join("")}
        </ol>
      </div>

      <div class="section-block">
        <h2><i class="fa-solid fa-lightbulb" style="color:var(--warning-500)"></i> AI Cooking Tips</h2>
        <ul class="tips-list">
          ${(r.tips || []).map((t) => `<li><i class="fa-solid fa-circle-check" style="color:var(--success-500)"></i> ${t}</li>`).join("")}
        </ul>
      </div>

      ${r.missingIngredients?.length ? `
      <div class="section-block">
        <h2>Missing Ingredients</h2>
        <ul class="ingredient-list missing-list">
          ${r.missingIngredients.map((m) => `<li><i class="fa-solid fa-circle-exclamation"></i> ${m}</li>`).join("")}
        </ul>
      </div>` : ""}

      ${r.alternatives?.length ? `
      <div class="section-block">
        <h2>Alternative Recipes</h2>
        <div class="alt-chips">
          ${r.alternatives.map((a) => `<span class="alt-chip">${a}</span>`).join("")}
        </div>
      </div>` : ""}

      <div class="recipe-card-actions" style="margin-top:32px">
        <button class="btn btn-primary" id="fullSaveBtn"><i class="fa-solid fa-bookmark"></i> Save Recipe</button>
        <button class="btn btn-outline" id="fullFavBtn"><i class="fa-solid fa-heart"></i> Add to Favorites</button>
      </div>
    </section>`;

  document.getElementById("fullSaveBtn").addEventListener("click", async () => {
    const saved = await isSaved(r.name);
    if (saved) { await unsaveRecipe(r.name); toast("Removed from saved", "success"); }
    else { await saveRecipe(r); toast("Recipe saved!", "success"); }
  });
  document.getElementById("fullFavBtn").addEventListener("click", async () => {
    const fav = await isFavorited(r.name);
    if (fav) { await unfavoriteRecipe(r.name); toast("Removed from favorites", "success"); }
    else { await favoriteRecipe(r); toast("Added to favorites!", "success"); }
  });
}

// ---------- Auth pages ----------
function renderLogin() {
  const view = document.getElementById("view");
  view.innerHTML = `
    <section class="auth-page">
      <div class="glass auth-card fade-up">
        <h2>Welcome Back</h2>
        <p class="sub">Login to access your recipes</p>
        <div class="auth-error" id="authError"></div>
        <form id="loginForm">
          <div class="form-group">
            <label>Email</label>
            <input type="email" id="emailInput" required placeholder="you@example.com" />
          </div>
          <div class="form-group">
            <label>Password</label>
            <input type="password" id="passwordInput" required placeholder="••••••••" />
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%"><i class="fa-solid fa-right-to-bracket"></i> Login</button>
        </form>
        <p class="auth-switch">Don't have an account? <a href="#signup">Sign up</a></p>
        <p class="auth-switch"><a href="#home" style="color:var(--text-muted)">Continue as guest</a></p>
      </div>
    </section>`;

  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("emailInput").value;
    const password = document.getElementById("passwordInput").value;
    const errEl = document.getElementById("authError");
    try {
      const { doLogin } = await import("./auth.js");
      await doLogin(email, password);
      toast("Login successful!", "success");
      location.hash = "#home";
    } catch (err) {
      errEl.textContent = err.message || "Login failed. Check your credentials.";
    }
  });
}

function renderSignup() {
  const view = document.getElementById("view");
  view.innerHTML = `
    <section class="auth-page">
      <div class="glass auth-card fade-up">
        <h2>Create Account</h2>
        <p class="sub">Start your AI cooking journey</p>
        <div class="auth-error" id="authError"></div>
        <form id="signupForm">
          <div class="form-group">
            <label>Full Name</label>
            <input type="text" id="nameInput" required placeholder="Your name" />
          </div>
          <div class="form-group">
            <label>Email</label>
            <input type="email" id="emailInput" required placeholder="you@example.com" />
          </div>
          <div class="form-group">
            <label>Password</label>
            <input type="password" id="passwordInput" required minlength="6" placeholder="At least 6 characters" />
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%"><i class="fa-solid fa-user-plus"></i> Sign Up</button>
        </form>
        <p class="auth-switch">Already have an account? <a href="#login">Login</a></p>
      </div>
    </section>`;

  document.getElementById("signupForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("nameInput").value;
    const email = document.getElementById("emailInput").value;
    const password = document.getElementById("passwordInput").value;
    const errEl = document.getElementById("authError");
    try {
      const { doSignup } = await import("./auth.js");
      await doSignup(name, email, password);
      toast("Account created!", "success");
      location.hash = "#home";
    } catch (err) {
      errEl.textContent = err.message || "Signup failed.";
    }
  });
}

// ---------- Profile ----------
async function renderProfile() {
  if (!isAuthed()) { location.hash = "#login"; return; }
  const user = getCurrentUser();
  const saved = await getSavedRecipes();
  const fav = await getFavoriteRecipes();
  const initial = user?.displayName?.[0]?.toUpperCase() || "U";
  document.getElementById("view").innerHTML = `
    <section class="profile-page fade-up">
      <div class="glass profile-header">
        <div class="profile-avatar">${initial}</div>
        <div class="profile-info">
          <h2>${user?.displayName || "Chef"}</h2>
          <p>${user?.email || ""}</p>
        </div>
      </div>
      <div class="stats-grid">
        <div class="glass stat-card"><div class="num">${saved.length}</div><div class="label">Saved Recipes</div></div>
        <div class="glass stat-card"><div class="num">${fav.length}</div><div class="label">Favorite Recipes</div></div>
      </div>
      <div style="text-align:center;margin-top:32px">
        <button class="btn btn-outline" id="profileLogout"><i class="fa-solid fa-right-from-bracket"></i> Logout</button>
      </div>
    </section>`;
  document.getElementById("profileLogout").addEventListener("click", async () => {
    await doLogout();
    toast("Logged out", "success");
    location.hash = "#home";
  });
}

// ---------- Saved / Favorites ----------
async function renderSaved() {
  if (!isAuthed()) { location.hash = "#login"; return; }
  const list = await getSavedRecipes();
  renderListPage("Saved Recipes", list, "bookmark");
}

async function renderFavorites() {
  if (!isAuthed()) { location.hash = "#login"; return; }
  const list = await getFavoriteRecipes();
  renderListPage("Favorite Recipes", list, "heart");
}

function renderListPage(title, list, icon) {
  const view = document.getElementById("view");
  view.innerHTML = `
    <section class="list-page fade-up">
      <h2 class="section-title">${title}</h2>
      <input class="search-bar" id="searchBar" placeholder="Search recipes..." />
      <div id="listContainer"></div>
    </section>`;

  const container = document.getElementById("listContainer");
  const searchBar = document.getElementById("searchBar");

  function draw(filter = "") {
    const filtered = list.filter((r) => r.name.toLowerCase().includes(filter.toLowerCase()));
    if (!filtered.length) {
      container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-${icon}"></i><p>No recipes here yet.</p></div>`;
      return;
    }
    renderRecipeCards(filtered, container);
  }
  draw();
  searchBar.addEventListener("input", () => draw(searchBar.value));
}

// ---------- Help ----------
function renderHelp() {
  document.getElementById("view").innerHTML = `
    <section class="help-page fade-up">
      <h2 class="section-title">Help & Guide</h2>
      <p class="section-sub">Everything you need to use Kitchen Companion AI</p>

      <div class="help-section glass" style="padding:28px">
        <h2>How to Use</h2>
        <ol style="padding-left:20px;line-height:2">
          <li>Navigate to the <strong>Generate</strong> page from the navbar.</li>
          <li>Enter the ingredients you have, separated by commas.</li>
          <li>Optionally select a diet preference and serving size.</li>
          <li>Click <strong>Generate Recipes</strong> and let the AI work.</li>
          <li>Browse recipe cards and click <strong>View Recipe</strong> for full details.</li>
          <li>Save or favorite recipes to revisit them later.</li>
        </ol>
      </div>

      <div class="help-section glass" style="padding:28px">
        <h2>Features</h2>
        <ul style="padding-left:20px;line-height:2">
          <li><strong>AI Recipe Generation</strong> — multiple recipes from your ingredients.</li>
          <li><strong>Guest Mode</strong> — browse recipes without an account (full view requires login).</li>
          <li><strong>Save & Favorite</strong> — store recipes in your personal collection.</li>
          <li><strong>Search</strong> — filter your saved and favorite recipes.</li>
          <li><strong>Random Recipe</strong> — get a surprise suggestion.</li>
          <li><strong>Dark Mode</strong> — toggle via the moon icon in the navbar.</li>
          <li><strong>Nutrition Facts</strong> — protein, carbs, fat, and calories per recipe.</li>
          <li><strong>AI Cooking Tips & Missing Ingredients</strong> — smart suggestions.</li>
        </ul>
      </div>

      <div class="help-section">
        <h2>FAQ</h2>
        ${faqItem("Do I need an account to use the app?", "You can generate and view recipe cards as a guest. Viewing the full recipe, saving, and favoriting require an account.")}
        ${faqItem("How does the AI generate recipes?", "We send your ingredients to the Groq API, which returns tailored recipes with nutrition, steps, and tips.")}
        ${faqItem("Is my data secure?", "Yes. Authentication is handled by Firebase Auth and your recipes are stored in Firestore with per-user access.")}
        ${faqItem("Can I use the app offline?", "The app requires an internet connection to generate recipes via the AI API.")}
        ${faqItem("How do I switch to dark mode?", "Click the moon icon in the navigation bar to toggle between light and dark themes.")}
      </div>

      <div class="help-section glass" style="padding:28px">
        <h2>User Guide</h2>
        <p style="color:var(--text-muted);line-height:1.8">
          Kitchen Companion AI is designed to reduce food waste and inspire cooking. Start by entering whatever ingredients you have on hand — even just a few basics. The AI will suggest creative ways to combine them into meals. Use the diet filter to match your preferences, and the serving selector to scale portions. When you find a recipe you love, save it or mark it as a favorite so you can return to it anytime from your profile. The random recipe button is great when you're feeling adventurous.
        </p>
      </div>
    </section>`;

  view.querySelectorAll(".faq-q").forEach((q) => {
    q.addEventListener("click", () => q.parentElement.classList.toggle("open"));
  });
}

function faqItem(q, a) {
  return `<div class="faq-item">
    <div class="faq-q">${q} <i class="fa-solid fa-chevron-down"></i></div>
    <div class="faq-a"><p>${a}</p></div>
  </div>`;
}

// ---------- Footer ----------
function renderFooter() {
  document.getElementById("footer").innerHTML = `<div class="footer">Kitchen Companion AI &copy; 2026 — Your Smart Cooking Assistant</div>`;
}

// ---------- Init ----------
onUserChange((user) => {
  currentUser = user;
  router();
});

renderFooter();
router();
