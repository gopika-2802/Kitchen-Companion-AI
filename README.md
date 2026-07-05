# Kitchen Companion AI – Your Smart Cooking Assistant

An AI-powered recipe recommendation web application. Users enter the ingredients they have, and the app generates multiple recipes using the Groq API, complete with nutrition facts, cooking steps, and AI tips.

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES modules)
- **Backend:** Node.js, Express.js
- **Auth & Database:** Firebase Authentication, Firebase Firestore
- **AI:** Groq API (LLaMA models)
- **Containerization:** Docker
- **Cloud:** Azure App Service ready

## Features

- AI recipe generation from ingredients
- Guest mode (browse cards; full view requires login)
- Firebase authentication (signup, login, logout, session persistence)
- Save and favorite recipes (Firestore)
- Search saved/favorite recipes
- Random recipe button
- Dark mode
- Responsive design with glassmorphism UI
- Nutrition facts, health ratings, difficulty badges
- AI cooking tips, missing ingredients, alternative recipes
- Profile page with stats
- Help & Guide page

## Project Structure

```
kitchen-companion-ai/
├── server.js              # Express server + API routes
├── src/
│   ├── groqService.js      # Groq API integration
│   └── firebaseAdmin.js    # Firebase Admin token verification
├── public/
│   ├── index.html          # SPA entry
│   ├── style.css           # Full styling
│   └── js/
│       ├── firebase-config.js  # Firebase client init
│       ├── auth.js             # Auth helpers
│       ├── recipeStore.js      # Firestore save/favorite logic
│       └── app.js              # Router + all views
├── Dockerfile
├── docker-compose.yml
├── azure-deploy.json
├── .env.example
└── package.json
```

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your keys:

```bash
cp .env.example .env
```

### 3. Firebase setup

1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Create a new project.
3. Enable **Authentication** → Sign-in method → **Email/Password**.
4. Enable **Cloud Firestore** (start in production mode).
5. In Project Settings → General → "Your apps", add a web app and copy the config values into `.env` (the `VITE_FIREBASE_*` variables).
6. In Project Settings → Service Accounts, generate a new private key and copy the `project_id`, `client_email`, and `private_key` into the `FIREBASE_*` variables in `.env`.

### 4. Groq API setup

1. Get an API key from [Groq Console](https://console.groq.com/).
2. Set `GROQ_API_KEY` in `.env`.
3. Optionally set `GROQ_MODEL` (default: `llama-3.3-70b-versatile`).

> **Note:** If no Groq key is configured, the app falls back to built-in demo recipes so you can still explore the UI.

### 5. Run locally

```bash
npm start
```

Visit `http://localhost:5000`.

## Docker

Build and run with Docker:

```bash
docker build -t kitchen-companion-ai .
docker run -p 5000:5000 --env-file .env kitchen-companion-ai
```

Or with Docker Compose:

```bash
docker-compose up --build
```

## Azure Deployment

### Option A: Azure App Service (Node runtime)

```bash
az group create --name kc-rg --location eastus
az appservice plan create --name kc-plan --resource-group kc-rg --sku B1 --is-linux
az webapp create --name kitchen-companion-ai --resource-group kc-rg --plan kc-plan --runtime "NODE:20-lts"
az webapp up --name kitchen-companion-ai --resource-group kc-rg
```

Set environment variables in the Azure Portal (Configuration → Application settings) using the values from `.env`.

### Option B: Azure Container Apps (Docker)

```bash
az acr create --name kcregistry --resource-group kc-rg --sku Basic
az acr build --registry kcregistry --image kitchen-companion-ai .
az containerapp create --name kc-app --resource-group kc-rg --image kcregistry.azurecr.io/kitchen-companion-ai:latest --target-port 5000 --ingress external
```

## API Endpoints

| Method | Path             | Auth | Description                          |
|--------|------------------|------|--------------------------------------|
| POST   | `/api/generate`  | No   | Generate recipes from ingredients    |
| POST   | `/api/save`      | Yes  | Save a recipe (validates auth)       |
| POST   | `/api/favorites` | Yes  | Favorite a recipe (validates auth)  |
| GET    | `/api/profile`   | Yes  | Returns decoded user profile         |
| GET    | `/api/health`    | No   | Health check                         |

## License

MIT
