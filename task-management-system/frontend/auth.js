/* =====================================================
   auth.js — shared Supabase client + helpers.
   Fill in SUPABASE_URL and SUPABASE_ANON_KEY below.
   ===================================================== */

const SUPABASE_URL = "https://jsayzodjzaugtghfjxue.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpzYXl6b2RqemF1Z3RnaGZqeHVlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQxODk1MDQsImV4cCI6MjA5OTc2NTUwNH0.E4IdBvfgD8uCVZg32pawUbX1nCcLPxlpb4tLvprMKao";

// Optional: point at your Express backend (used by the backend variant).
// Set to "" to talk to Supabase directly from the browser.
const API_BASE = "";

// Storage bucket for file/image attachments.
const ATTACHMENT_BUCKET = "task-attachments";

// Create a single Supabase client for the browser.
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const Auth = {
  client: sb,
  bucket: ATTACHMENT_BUCKET,
  apiBase: API_BASE,

  /** Return the current profile, or null if not logged in. */
  async currentProfile() {
    const { data } = await sb.auth.getUser();
    if (!data?.user) return null;
    const { data: profile } = await sb
      .from("profiles").select("*").eq("id", data.user.id).single();
    return profile || null;
  },

  async signIn(email, password) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },

  async signUp(name, email, password, role) {
    const { data, error } = await sb.auth.signUp({
      email, password,
      options: { data: { name, role: role || "user" } },
    });
    if (error) throw error;
    // Insert profile row (RLS: users may only insert their own id).
    if (data.user) {
      await sb.from("profiles").upsert({
        id: data.user.id, name, email, role: role || "user",
      });
    }
    return data;
  },

  async signOut() {
    await sb.auth.signOut();
    location.href = "login.html";
  },

  /** Redirect to login if not authenticated, or wrong role. */
  async requireRole(role) {
    const p = await this.currentProfile();
    if (!p) { location.href = "login.html"; return null; }
    if (role && p.role !== role) {
      location.href = p.role === "admin" ? "admin.html" : "user.html";
      return null;
    }
    return p;
  },

  /** Upload a File object to Supabase Storage. Returns { name, url, type, size }. */
  async uploadFile(file, userId) {
    const safe = file.name.replace(/[^a-z0-9._-]/gi, "_");
    const path = `${userId}/${Date.now()}-${safe}`;
    const { error } = await sb.storage.from(ATTACHMENT_BUCKET)
      .upload(path, file, { cacheControl: "3600", upsert: false });
    if (error) throw error;
    const { data: pub } = sb.storage.from(ATTACHMENT_BUCKET).getPublicUrl(path);
    return { name: file.name, url: pub.publicUrl, type: file.type, size: file.size };
  },
};

// Small toast helper used across app pages.
function toast(msg, type = "") {
  const el = document.getElementById("toast");
  if (!el) return alert(msg);
  el.textContent = msg;
  el.className = "toast show " + type;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (el.className = "toast"), 2500);
}

// Helper to close any modal via [data-close] elements.
document.addEventListener("click", (e) => {
  if (e.target.matches("[data-close]")) {
    e.target.closest(".modal-backdrop")?.classList.remove("open");
  }
});

window.Auth = Auth;
window.toast = toast;