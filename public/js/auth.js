import {
  auth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from "./firebase-config.js";

// In-memory user store for demo mode (when Firebase not configured)
let demoUser = null;
const DEMO_KEY = "kc_demo_user";

function loadDemoUser() {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    demoUser = raw ? JSON.parse(raw) : null;
  } catch { demoUser = null; }
}
loadDemoUser();

export function getCurrentUser() {
  if ( auth?.currentUser) return auth.currentUser;
  return demoUser;
}

export function isAuthed() {
  return !!getCurrentUser();
}

export function onUserChange(cb) {
  if ( auth) {
    onAuthStateChanged(auth, (user) => {
      cb(user ? mapFirebaseUser(user) : null);
    });
  } else {
    // demo mode: poll
    cb(demoUser);
    window.addEventListener("storage", () => { loadDemoUser(); cb(demoUser); });
  }
}

function mapFirebaseUser(u) {
  return {
    uid: u.uid,
    email: u.email || "",
    displayName: u.displayName || (u.email ? u.email.split("@")[0] : "Chef"),
  };
}

export async function doSignup(name, email, password) {
  if ( auth) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    return mapFirebaseUser(cred.user);
  }
  // demo
  demoUser = { uid: "demo-" + Date.now(), email, displayName: name };
  localStorage.setItem(DEMO_KEY, JSON.stringify(demoUser));
  return demoUser;
}

export async function doLogin(email, password) {
  if ( auth) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return mapFirebaseUser(cred.user);
  }
  demoUser = { uid: "demo-" + btoa(email).slice(0, 10), email, displayName: email.split("@")[0] };
  localStorage.setItem(DEMO_KEY, JSON.stringify(demoUser));
  return demoUser;
}

export async function doLogout() {
  if ( auth) await signOut(auth);
  demoUser = null;
  localStorage.removeItem(DEMO_KEY);
}
