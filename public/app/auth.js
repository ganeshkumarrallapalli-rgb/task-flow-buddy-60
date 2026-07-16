/* =====================================================
   auth.js — shared auth/data helpers.
   The live preview ships with seeded demo data so it runs
   immediately even before the external database is set up.
   ===================================================== */

const SUPABASE_URL = "https://jsayzodjzaugtghfjxue.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpzYXl6b2RqemF1Z3RnaGZqeHVlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQxODk1MDQsImV4cCI6MjA5OTc2NTUwNH0.E4IdBvfgD8uCVZg32pawUbX1nCcLPxlpb4tLvprMKao";
const API_BASE = "";
const ATTACHMENT_BUCKET = "task-attachments";

const sb = window.supabase?.createClient
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const DEMO_DB_KEY = "taskflow_demo_db_v3";
const DEMO_SESSION_KEY = "taskflow_demo_session_v3";

function todayPlus(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function seedDemoDb() {
  if (localStorage.getItem(DEMO_DB_KEY)) return;
  const profiles = [
    { id: "admin-1", name: "John Admin", email: "admin1@taskmanager.com", password: "Admin@123", role: "admin", created_at: "2026-01-01T09:00:00.000Z" },
    { id: "admin-2", name: "Sarah Admin", email: "admin2@taskmanager.com", password: "Admin@123", role: "admin", created_at: "2026-01-01T09:05:00.000Z" },
    { id: "user-alice", name: "Alice Johnson", email: "alice@taskmanager.com", password: "User@123", role: "user", created_at: "2026-01-01T09:10:00.000Z" },
    { id: "user-bob", name: "Bob Smith", email: "bob@taskmanager.com", password: "User@123", role: "user", created_at: "2026-01-01T09:15:00.000Z" },
    { id: "user-charlie", name: "Charlie Brown", email: "charlie@taskmanager.com", password: "User@123", role: "user", created_at: "2026-01-01T09:20:00.000Z" },
  ];
  const tasks = [
    { id: "task-1", title: "Complete HTML Portfolio", description: "Build a personal portfolio page using semantic HTML.", reference_link: "https://developer.mozilla.org/en-US/docs/Web/HTML", notes: "Use semantic tags. Deploy on GitHub Pages when done.", deadline: todayPlus(5), status: "Pending", priority: "Medium", assigned_to: "user-alice", assigned_by: "admin-1", admin_comment: null, attachments: [], created_at: "2026-01-02T10:00:00.000Z", updated_at: "2026-01-02T10:00:00.000Z" },
    { id: "task-2", title: "Watch JavaScript Tutorial", description: "Watch the JS crash course and submit a summary link or notes.", reference_link: "https://javascript.info/", notes: "Write a short summary in the notes area.", deadline: todayPlus(3), status: "Needs Review", priority: "Low", assigned_to: "user-alice", assigned_by: "admin-1", admin_comment: null, attachments: [{ name: "summary-notes.txt", url: "data:text/plain;charset=utf-8,JavaScript%20summary%20submitted%20for%20review.", type: "text/plain", size: 56 }], created_at: "2026-01-02T11:00:00.000Z", updated_at: "2026-01-03T12:00:00.000Z" },
    { id: "task-3", title: "Read Express Documentation", description: "Read the routing and middleware chapters.", reference_link: "https://expressjs.com/", notes: "Try building a hello-world route.", deadline: todayPlus(7), status: "Completed", priority: "Medium", assigned_to: "user-alice", assigned_by: "admin-2", admin_comment: "Approved. Good work.", attachments: [], created_at: "2026-01-02T12:00:00.000Z", updated_at: "2026-01-04T12:00:00.000Z" },
    { id: "task-4", title: "Design Login Page", description: "Design a clean login page in Figma.", reference_link: "https://www.figma.com/", notes: "Blue accent, white background.", deadline: todayPlus(4), status: "Pending", priority: "High", assigned_to: "user-bob", assigned_by: "admin-1", admin_comment: "Please include mobile and desktop frames.", attachments: [], created_at: "2026-01-02T13:00:00.000Z", updated_at: "2026-01-02T13:00:00.000Z" },
    { id: "task-5", title: "Database Schema Review", description: "Review the current tasks table schema.", reference_link: "https://supabase.com/docs/guides/database", notes: "Suggest indexes and constraints.", deadline: todayPlus(2), status: "Needs Review", priority: "Medium", assigned_to: "user-bob", assigned_by: "admin-2", admin_comment: null, attachments: [{ name: "schema-review-link", url: "https://example.com/schema-review", type: "link", size: 0 }], created_at: "2026-01-02T14:00:00.000Z", updated_at: "2026-01-03T13:00:00.000Z" },
    { id: "task-6", title: "API Testing using Postman", description: "Create a Postman collection for every endpoint.", reference_link: "https://www.postman.com/", notes: "Export the collection and attach it.", deadline: todayPlus(6), status: "Pending", priority: "Medium", assigned_to: "user-charlie", assigned_by: "admin-1", admin_comment: null, attachments: [], created_at: "2026-01-02T15:00:00.000Z", updated_at: "2026-01-02T15:00:00.000Z" },
    { id: "task-7", title: "CSS Dashboard Design", description: "Design a responsive dashboard layout.", reference_link: "https://css-tricks.com/", notes: "Card layout, soft shadows.", deadline: todayPlus(8), status: "Pending", priority: "Low", assigned_to: "user-charlie", assigned_by: "admin-2", admin_comment: null, attachments: [], created_at: "2026-01-02T16:00:00.000Z", updated_at: "2026-01-02T16:00:00.000Z" },
    { id: "task-8", title: "Prepare Project Documentation", description: "Write the README and project-info files.", reference_link: "https://www.markdownguide.org/", notes: "Cover installation, deployment, workflow.", deadline: todayPlus(10), status: "Completed", priority: "High", assigned_to: "user-charlie", assigned_by: "admin-1", admin_comment: "Approved and archived.", attachments: [], created_at: "2026-01-02T17:00:00.000Z", updated_at: "2026-01-04T15:00:00.000Z" },
  ];
  localStorage.setItem(DEMO_DB_KEY, JSON.stringify({ profiles, tasks }));
}

function readDb() {
  seedDemoDb();
  return JSON.parse(localStorage.getItem(DEMO_DB_KEY));
}

function writeDb(db) {
  localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
}

function publicProfile(profile) {
  if (!profile) return null;
  const { password, ...safe } = profile;
  return safe;
}

function currentDemoSession() {
  const raw = localStorage.getItem(DEMO_SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

function isDemoSession() {
  return Boolean(currentDemoSession());
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error("File upload failed"));
    reader.readAsDataURL(file);
  });
}

function withAssignee(task, profiles) {
  return { ...task, assignee: publicProfile(profiles.find((p) => p.id === task.assigned_to)) };
}

class DemoQuery {
  constructor(table) {
    this.table = table;
    this.op = "select";
    this.filters = [];
    this.sort = null;
    this.payload = null;
    this.wantSingle = false;
  }
  select(columns = "*") { this.op = "select"; this.columns = columns; return this; }
  insert(payload) { this.op = "insert"; this.payload = payload; return this; }
  update(payload) { this.op = "update"; this.payload = payload; return this; }
  delete() { this.op = "delete"; return this; }
  upsert(payload) { this.op = "upsert"; this.payload = payload; return this; }
  eq(column, value) { this.filters.push({ column, value }); return this; }
  order(column, options = {}) { this.sort = { column, ascending: options.ascending !== false }; return this; }
  single() { this.wantSingle = true; return this.execute(); }
  maybeSingle() { this.wantSingle = true; return this.execute(); }
  then(resolve, reject) { return this.execute().then(resolve, reject); }
  execute() {
    try {
      const db = readDb();
      const rows = db[this.table] || [];
      const matches = (row) => this.filters.every((f) => row[f.column] === f.value);
      let result;

      if (this.op === "select") {
        result = rows.filter(matches).map((row) => ({ ...row }));
        if (this.table === "profiles") result = result.map(publicProfile);
        if (this.table === "tasks") result = result.map((row) => withAssignee(row, db.profiles));
        if (this.sort) {
          const direction = this.sort.ascending ? 1 : -1;
          result.sort((a, b) => String(a[this.sort.column] || "").localeCompare(String(b[this.sort.column] || "")) * direction);
        }
        return Promise.resolve({ data: this.wantSingle ? (result[0] || null) : result, error: null });
      }

      if (this.op === "insert") {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        result = items.map((item) => {
          const now = new Date().toISOString();
          const row = { id: item.id || `${this.table}-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`, created_at: now, updated_at: now, ...item };
          if (this.table === "tasks") row.attachments = row.attachments || [];
          rows.push(row);
          return { ...row };
        });
        db[this.table] = rows;
        writeDb(db);
        return Promise.resolve({ data: Array.isArray(this.payload) ? result : result[0], error: null });
      }

      if (this.op === "update") {
        result = [];
        db[this.table] = rows.map((row) => {
          if (!matches(row)) return row;
          const updated = { ...row, ...this.payload, updated_at: new Date().toISOString() };
          result.push({ ...updated });
          return updated;
        });
        writeDb(db);
        return Promise.resolve({ data: this.wantSingle ? (result[0] || null) : result, error: null });
      }

      if (this.op === "delete") {
        result = rows.filter(matches);
        db[this.table] = rows.filter((row) => !matches(row));
        writeDb(db);
        return Promise.resolve({ data: result, error: null });
      }

      if (this.op === "upsert") {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        result = items.map((item) => {
          const existingIndex = rows.findIndex((row) => row.id === item.id || row.email === item.email);
          if (existingIndex >= 0) {
            rows[existingIndex] = { ...rows[existingIndex], ...item };
            return { ...rows[existingIndex] };
          }
          const row = { id: item.id || `profile-${Date.now()}`, created_at: new Date().toISOString(), ...item };
          rows.push(row);
          return { ...row };
        });
        db[this.table] = rows;
        writeDb(db);
        return Promise.resolve({ data: Array.isArray(this.payload) ? result : result[0], error: null });
      }

      return Promise.resolve({ data: null, error: null });
    } catch (error) {
      return Promise.resolve({ data: null, error });
    }
  }
}

const demoClient = { from: (table) => new DemoQuery(table) };

const Auth = {
  get client() { return isDemoSession() || !sb ? demoClient : sb; },
  bucket: ATTACHMENT_BUCKET,
  apiBase: API_BASE,

  async currentProfile() {
    seedDemoDb();
    const session = currentDemoSession();
    if (session?.user?.id) {
      const profile = readDb().profiles.find((p) => p.id === session.user.id);
      return publicProfile(profile);
    }
    if (!sb) return null;
    try {
      const { data } = await sb.auth.getUser();
      if (!data?.user) return null;
      const { data: profile } = await sb.from("profiles").select("*").eq("id", data.user.id).single();
      return profile || null;
    } catch (_) {
      return null;
    }
  },

  async signIn(email, password) {
    seedDemoDb();
    const normalized = email.trim().toLowerCase();
    const demoUser = readDb().profiles.find((p) => p.email.toLowerCase() === normalized && p.password === password);
    if (demoUser) {
      localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify({ user: { id: demoUser.id, email: demoUser.email } }));
      return { user: publicProfile(demoUser), session: { demo: true } };
    }
    if (!sb) throw new Error("Invalid login credentials");
    const { data, error } = await sb.auth.signInWithPassword({ email: normalized, password });
    if (error) throw error;
    localStorage.removeItem(DEMO_SESSION_KEY);
    return data;
  },

  async signUp(name, email, password, role) {
    seedDemoDb();
    const db = readDb();
    const normalized = email.trim().toLowerCase();
    if (db.profiles.some((p) => p.email.toLowerCase() === normalized)) throw new Error("An account with this email already exists");
    const profile = { id: `user-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`, name, email: normalized, password, role: role || "user", created_at: new Date().toISOString() };
    db.profiles.push(profile);
    writeDb(db);
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify({ user: { id: profile.id, email: profile.email } }));
    return { user: publicProfile(profile), session: { demo: true } };
  },

  async signOut() {
    localStorage.removeItem(DEMO_SESSION_KEY);
    if (sb) await sb.auth.signOut().catch(() => {});
    location.href = "login.html";
  },

  async requireRole(role) {
    const p = await this.currentProfile();
    if (!p) { location.href = "login.html"; return null; }
    if (role && p.role !== role) {
      location.href = p.role === "admin" ? "admin.html" : "user.html";
      return null;
    }
    return p;
  },

  async uploadFile(file, userId) {
    if (isDemoSession() || !sb) return { name: file.name, url: await fileToDataUrl(file), type: file.type, size: file.size };
    const safe = file.name.replace(/[^a-z0-9._-]/gi, "_");
    const path = `${userId}/${Date.now()}-${safe}`;
    const { error } = await sb.storage.from(ATTACHMENT_BUCKET).upload(path, file, { cacheControl: "3600", upsert: false });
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