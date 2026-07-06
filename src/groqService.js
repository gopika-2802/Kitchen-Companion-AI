import dotenv from "dotenv";
dotenv.config();

/**
 * Generate recipes from a list of ingredients using the Groq API.
 * Returns an array of recipe objects with full details.
 */
export async function generateRecipes(ingredients, preferences = {}) {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

  if (!apiKey || apiKey === "placeholder-key") {
    // Fallback demo recipes when no API key configured
    return demoRecipes(ingredients);
  }

  const prompt = buildPrompt(ingredients, preferences);

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content:
            "You are a professional chef and nutritionist. Respond ONLY with valid JSON, no markdown, no explanation.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 2500,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    console.error("Groq API error:", response.status, text);
    throw new Error(`Groq API returned ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || "";

  try {
    const cleaned = content.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed.recipes)) return parsed.recipes;
    if (Array.isArray(parsed)) return parsed;
    throw new Error("Unexpected AI response shape");
  } catch (err) {
    console.error("Parse error:", err.message, content.slice(0, 200));
    return demoRecipes(ingredients);
  }
}

function buildPrompt(ingredients, preferences) {
  const diet = preferences.diet ? `Dietary preference: ${preferences.diet}.` : "";
  const servings = preferences.servings ? `Servings: ${preferences.servings}.` : "Servings: 2.";
  return `Generate 3 creative recipes using these ingredients: ${ingredients}.
${diet} ${servings}
For each recipe provide:
- name (string)
- difficulty ("Easy", "Medium", or "Hard")
- prepTime (string, e.g. "10 min")
- cookTime (string, e.g. "25 min")
- calories (integer)
- nutrition: { protein, carbs, fat } in grams (integers)
- healthRating (integer 1-5)
- ingredients (array of strings, full list needed)
- steps (array of strings, ordered cooking steps)
- tips (array of strings, AI cooking tips)
- missingIngredients (array of strings the user may need beyond what they listed)
- alternatives (array of strings, names of alternative recipes)
Respond as JSON: { "recipes": [ ... ] }`;
}

function demoRecipes(ingredients) {
  const base = ingredients.split(",")[0]?.trim() || "vegetables";
  return [
    {
      name: `Garlic Butter ${base} Stir-Fry`,
      difficulty: "Easy",
      prepTime: "10 min",
      cookTime: "15 min",
      calories: 320,
      nutrition: { protein: 12, carbs: 28, fat: 18 },
      healthRating: 4,
      ingredients: [base, "garlic", "butter", "soy sauce", "black pepper", "olive oil"],
      steps: [
        `Wash and chop the ${base}.`,
        "Heat butter and olive oil in a pan over medium heat.",
        "Add minced garlic and sauté until fragrant.",
        `Add the ${base} and stir-fry for 8-10 minutes.`,
        "Season with soy sauce and black pepper. Serve hot.",
      ],
      tips: [
        "Do not overcook to retain crunch and nutrients.",
        "Add a splash of lemon juice for brightness.",
      ],
      missingIngredients: ["garlic", "butter", "soy sauce"],
      alternatives: [`Roasted ${base}`, `${base} Soup`],
    },
    {
      name: `Creamy ${base} Pasta`,
      difficulty: "Medium",
      prepTime: "15 min",
      cookTime: "25 min",
      calories: 540,
      nutrition: { protein: 18, carbs: 62, fat: 22 },
      healthRating: 3,
      ingredients: [base, "pasta", "cream", "parmesan", "garlic", "black pepper"],
      steps: [
        "Boil pasta until al dente, drain and set aside.",
        `Sauté chopped ${base} and garlic in a pan.`,
        "Add cream and parmesan, simmer until thick.",
        "Toss pasta in the sauce, season and serve.",
      ],
      tips: [
        "Reserve pasta water to adjust sauce consistency.",
        "Use fresh parmesan for best flavor.",
      ],
      missingIngredients: ["pasta", "cream", "parmesan"],
      alternatives: [`${base} Risotto`, `${base} Alfredo`],
    },
    {
      name: `Spicy ${base} Curry`,
      difficulty: "Hard",
      prepTime: "20 min",
      cookTime: "40 min",
      calories: 480,
      nutrition: { protein: 16, carbs: 34, fat: 28 },
      healthRating: 4,
      ingredients: [base, "onion", "tomato", "curry powder", "coconut milk", "ginger", "garlic"],
      steps: [
        `Chop ${base}, onion, and tomato.`,
        "Toast curry powder in oil, add ginger and garlic.",
        "Add onion and cook until golden.",
        "Add tomato and cook until soft.",
        "Pour in coconut milk, simmer 20 minutes.",
        `Add ${base} and cook until tender. Serve with rice.`,
      ],
      tips: [
        "Bloom spices in hot oil for deeper flavor.",
        "Adjust chili to taste.",
      ],
      missingIngredients: ["onion", "tomato", "curry powder", "coconut milk"],
      alternatives: [`${base} Tikka Masala`, `${base} Coconut Stew`],
    },
  ];
}
export async function generateDishRecipe(dishName, servings = 2) {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

  const prompt = `
Provide complete recipe details for the dish "${dishName}" for ${servings} servings.

Adjust all ingredient quantities, cooking time, calories and nutrition values based on ${servings} servings.

Respond ONLY as valid JSON.

{
  "name": "",
  "difficulty": "",
  "prepTime": "",
  "cookTime": "",
  "calories": 0,
  "healthRating": 5,
  "nutrition": {
    "protein": 0,
    "carbs": 0,
    "fat": 0
  },
  "ingredients": [
  "2 cups Rice",
  "1 Onion",
  "2 Tomatoes"
],
  "steps": [],
  "tips": [],
  "missingIngredients": [],
    "alternatives": []
}

IMPORTANT:
- ingredients MUST be an array of plain strings.
- steps MUST be an array of plain strings.
- tips MUST be an array of plain strings.
- alternatives MUST be an array of plain strings.
- Do NOT return objects inside arrays.
- Example ingredients:
[
  "2 cups Rice",
  "1 Onion",
  "2 Tomatoes"
]
`;

  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content:
              "You are a professional chef. Reply only with valid JSON."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1800
      })
    }
  );

  if (!response.ok) {
    throw new Error("Groq API Error");
  }

  const data = await response.json();

  const content =
    data.choices[0].message.content
      .replace(/```json|```/g, "")
      .trim();

  return JSON.parse(content);

}