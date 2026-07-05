import {
  auth,
  db,
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  query,
  where,
} from "./firebase-config.js";

const LOCAL_SAVED = "kc_saved_recipes";
const LOCAL_FAV = "kc_fav_recipes";

function localGet(key) {
  try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; }
}
function localSet(key, arr) {
  localStorage.setItem(key, JSON.stringify(arr));
}

export async function saveRecipe(recipe) {
  if ( auth?.currentUser && db) {
    const ref = doc(db, "savedRecipes", auth.currentUser.uid + "_" + slug(recipe.name));
    await setDoc(ref, { ...recipe, uid: auth.currentUser.uid, savedAt: Date.now() });
    return;
  }
  const arr = localGet(LOCAL_SAVED);
  if (!arr.find((r) => r.name === recipe.name)) {
    arr.push({ ...recipe, savedAt: Date.now() });
    localSet(LOCAL_SAVED, arr);
  }
}

export async function unsaveRecipe(name) {
  if ( auth?.currentUser && db) {
    await deleteDoc(doc(db, "savedRecipes", auth.currentUser.uid + "_" + slug(name)));
    return;
  }
  localSet(LOCAL_SAVED, localGet(LOCAL_SAVED).filter((r) => r.name !== name));
}

export async function getSavedRecipes() {
  if ( auth?.currentUser && db) {
    const q = query(collection(db, "savedRecipes"), where("uid", "==", auth.currentUser.uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data());
  }
  return localGet(LOCAL_SAVED);
}

export async function favoriteRecipe(recipe) {
  if ( auth?.currentUser && db) {
    const ref = doc(db, "favorites", auth.currentUser.uid + "_" + slug(recipe.name));
    await setDoc(ref, { ...recipe, uid: auth.currentUser.uid, favAt: Date.now() });
    return;
  }
  const arr = localGet(LOCAL_FAV);
  if (!arr.find((r) => r.name === recipe.name)) {
    arr.push({ ...recipe, favAt: Date.now() });
    localSet(LOCAL_FAV, arr);
  }
}

export async function unfavoriteRecipe(name) {
  if ( auth?.currentUser && db) {
    await deleteDoc(doc(db, "favorites", auth.currentUser.uid + "_" + slug(name)));
    return;
  }
  localSet(LOCAL_FAV, localGet(LOCAL_FAV).filter((r) => r.name !== name));
}

export async function getFavoriteRecipes() {
  if ( auth?.currentUser && db) {
    const q = query(collection(db, "favorites"), where("uid", "==", auth.currentUser.uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data());
  }
  return localGet(LOCAL_FAV);
}

export async function isSaved(name) {
  const list = await getSavedRecipes();
  return list.some((r) => r.name === name);
}
export async function isFavorited(name) {
  const list = await getFavoriteRecipes();
  return list.some((r) => r.name === name);
}

function slug(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
}
