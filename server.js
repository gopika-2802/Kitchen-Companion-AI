import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { generateRecipes, generateDishRecipe } from "./src/groqService.js";
import { verifyFirebaseToken } from "./src/firebaseAdmin.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Inject Firebase config into the frontend
app.get("/firebase-config.js", (req, res) => {
  const cfg = {
    apiKey: process.env.VITE_FIREBASE_API_KEY || "placeholder",
    authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || "placeholder",
    projectId: process.env.VITE_FIREBASE_PROJECT_ID || "placeholder",
    storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET || "placeholder",
    messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "placeholder",
    appId: process.env.VITE_FIREBASE_APP_ID || "placeholder",
  };
  res.type("application/javascript").send(`window.__FIREBASE_CONFIG__ = ${JSON.stringify(cfg)};`);
});

// Serve static frontend
app.use(express.static(path.join(__dirname, "public")));

// ---------- Auth middleware ----------
async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) {
    return res.status(401).json({ error: "Missing auth token" });
  }
  try {
    const decoded = await verifyFirebaseToken(token);
    if (!decoded) {
      return res.status(401).json({ error: "Invalid auth token" });
    }
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Authentication failed" });
  }
}

// ---------- API Routes ----------

// POST /api/generate  -> generate recipes from ingredients
app.post("/api/generate", async (req, res) => {
  try {
    const { ingredients, preferences } = req.body || {};
    if (!ingredients || !ingredients.trim()) {
      return res.status(400).json({ error: "Ingredients are required" });
    }
    const recipes = await generateRecipes(ingredients, preferences || {});
    res.json({ recipes });
  } catch (err) {
    console.error("Generate error:", err.message);
    res.status(500).json({ error: "Failed to generate recipes" });
  }
});
// POST /api/dish -> get complete details for a dish
app.post("/api/dish", async (req, res) => {

  try {

    const { dishName, servings } = req.body;

    if (!dishName || !dishName.trim()) {
      return res.status(400).json({
        error: "Dish name is required"
      });
    }

    const recipe = await generateDishRecipe(dishName, servings);
    res.json({
      recipe
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      error: "Failed to generate dish details"
    });

  }

});
// POST /api/save  -> save a recipe (requires auth)
app.post("/api/save", requireAuth, (req, res) => {
  try {
    const { recipe } = req.body || {};
    if (!recipe || !recipe.name) {
      return res.status(400).json({ error: "Recipe is required" });
    }
    // Frontend writes to Firestore directly; this endpoint validates auth + echoes.
    res.json({
      success: true,
      uid: req.user.uid,
      saved: recipe.name,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to save recipe" });
  }
});

// POST /api/favorites  -> favorite a recipe (requires auth)
app.post("/api/favorites", requireAuth, (req, res) => {
  try {
    const { recipe } = req.body || {};
    if (!recipe || !recipe.name) {
      return res.status(400).json({ error: "Recipe is required" });
    }
    res.json({
      success: true,
      uid: req.user.uid,
      favorited: recipe.name,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to favorite recipe" });
  }
});

// GET /api/profile  -> returns decoded user profile (requires auth)
app.get("/api/profile", requireAuth, (req, res) => {
  res.json({
    uid: req.user.uid,
    email: req.user.email || "",
    name: req.user.name || "",
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "kitchen-companion-ai" });
});

// SPA fallback
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Kitchen Companion AI running on port ${PORT}`);
});
