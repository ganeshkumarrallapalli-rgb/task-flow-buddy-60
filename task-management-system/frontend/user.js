/* User dashboard logic — tabs, hash routing, richer dashboard */

let ME = null;
let TASKS = [];
let CURRENT = null;
let PENDING_FILES = [];

const TAB_META = {
  dashboard: { title: "My Dashboard", hash: "#/dashboard" },
  mytasks:   { title: "My Tasks",     hash: "#/mytasks" },
};

init();

async function init() {
  ME = await Auth.requireRole("user");
  if (!ME) return;
  document.getElementById("userTag").textContent = `${ME.name} · user`;
  document.getElementById("logoutBtn").addEventListener("click", () => Auth.signOut());

  document.querySelectorAll(".nav-item[data-tab]").forEach((el) => {
    el.addEventListener("click", (e) => { e.preventDefault(); showTab(el.dataset.tab); });
  });
  window.addEventListener("hashchange", syncTabFromHash);

  document.getElementById("statusFilter").addEventListener("change", renderTasks);
  document.getElementById("submitForm").addEventListener("submit", submitTask);
  document.getElementById("submitFiles").addEventListener("change", (e) => {
    PENDING_FILES = Array.from(e.target.files || []);
    document.getElementById("submitFilesList").textContent =
      PENDING_FILES.map((f) => f.name).join(", ") || "";
  });

  await loadTasks();
  syncTabFromHash();
}

function syncTabFromHash() {
  const h = window.location.hash;
  const tab = Object.keys(TAB_META).find((k) => TAB_META[k].hash === h) || "dashboard";
  showTab(tab, true);
}

function showTab(tab, fromHash = false) {
  const meta = TAB_META[tab]; if (!meta) return;
  if (!fromHash && window.location.hash !== meta.hash) {
    window.location.hash = meta.hash; return;
  }
  document.querySelectorAll(".tab-section").forEach((s) => {
    s.style.display = s.dataset.section === tab ? "" : "none";
  });
  document.querySelectorAll(".nav-item[data-tab]").forEach((el) => {
    el.classList.toggle("active", el.dataset.tab === tab);
  });
  document.getElementById("pageTitle").textContent = meta.title;
}

async function loadTasks() {
  const { data, error } = await Auth.client
    .from("tasks").select("*")
    .eq("assigned_to", ME.id)
    .order("created_at", { ascending: false });
  if (error) { toast(error.message, "error"); return; }
  TASKS = data || [];
  renderStats();
  renderPriorityStats();
  renderUpcoming();
  renderRecent();
  renderTasks();
}

function renderStats() {
  const total = TASKS.length;
  const completed = TASKS.filter((t) => t.status === "Completed").length;
  const pending = TASKS.filter((t) => t.status === "Pending").length;
  const rev = TASKS.filter((t) => t.status === "Needs Review").length;
  const overdue = TASKS.filter((t) => t.deadline && new Date(t.deadline) < new Date() && t.status !== "Completed").length;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  const soon = TASKS.filter((t) => {
    if (!t.deadline || t.status === "Completed") return false;
    const d = new Date(t.deadline), now = new Date();
    const diff = (d - now) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 3;
  }).length;

  const cards = [
    { label: "Assigned", value: total, sub: "all tasks" },
    { label: "Completed", value: completed, sub: `${percent}% done` },
    { label: "Pending", value: pending, sub: "waiting to start" },
    { label: "Needs Review", value: rev, sub: "awaiting admin" },
    { label: "Overdue", value: overdue, sub: overdue ? "action needed" : "on track" },
    { label: "Due Soon", value: soon, sub: "next 3 days" },
    { label: "Completion", value: `${percent}%`, sub: `${completed}/${total} done` },
  ];
  document.getElementById("dashboard").innerHTML = cards.map((c) =>
    `<div class="card"><div class="label">${c.label}</div>
      <div class="value">${c.value}</div>
      <div class="sub">${c.sub || ""}</div></div>`).join("");
}

function renderPriorityStats() {
  const groups = ["High", "Medium", "Low"].map((p) => {
    const items = TASKS.filter((t) => (t.priority || "Medium") === p);
    const done = items.filter((t) => t.status === "Completed").length;
    return { label: `${p} priority`, value: `${done}/${items.length}`, sub: items.length ? `${Math.round(done/items.length*100)}% done` : "no tasks" };
  });
  document.getElementById("priorityStats").innerHTML = groups.map((c) =>
    `<div class="card"><div class="label">${c.label}</div>
      <div class="value">${c.value}</div>
      <div class="sub">${c.sub}</div></div>`).join("");
}

function renderUpcoming() {
  const upcoming = TASKS
    .filter((t) => t.deadline && t.status !== "Completed")
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 5);
  document.getElementById("upcomingBody").innerHTML = upcoming.map((t) => {
    const overdue = new Date(t.deadline) < new Date();
    return `<tr>
      <td>${escapeHtml(t.title)}</td>
      <td><span class="chip ${(t.priority||'medium').toLowerCase()}">${t.priority||'Medium'}</span></td>
      <td>${t.deadline}${overdue ? ' <span class="chip overdue">overdue</span>' : ''}</td>
      <td>${statusChip(t.status)}</td>
    </tr>`;
  }).join("") || `<tr><td colspan="4" style="text-align:center;color:var(--muted);">No upcoming deadlines.</td></tr>`;
}

function renderRecent() {
  const recent = [...TASKS].sort((a, b) =>
    new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at)
  ).slice(0, 5);
  document.getElementById("recentBody").innerHTML = recent.map((t) => `
    <tr>
      <td>${escapeHtml(t.title)}</td>
      <td>${statusChip(t.status)}</td>
      <td style="color:var(--muted);font-size:12px;">${t.updated_at ? new Date(t.updated_at).toLocaleString() : "—"}</td>
    </tr>`).join("") || `<tr><td colspan="3" style="text-align:center;color:var(--muted);">No activity.</td></tr>`;
}

function renderTasks() {
  const status = document.getElementById("statusFilter").value;
  const list = status ? TASKS.filter((t) => t.status === status) : TASKS;
  const grid = document.getElementById("taskGrid");
  grid.innerHTML = list.map((t) => cardHtml(t)).join("") ||
    `<div style="color:var(--muted);">No tasks.</div>`;
}

function cardHtml(t) {
  const chip = statusChip(t.status);
  const overdue = t.deadline && new Date(t.deadline) < new Date() && t.status !== "Completed";
  const canSubmit = t.status !== "Completed";
  const link = t.reference_link
    ? `<a href="${t.reference_link}" target="_blank" rel="noopener">Open reference</a>` : "";
  const rejected = t.admin_comment && t.status === "Pending"
    ? `<div style="background:#fef2f2;border:1px solid #fecaca;padding:8px;border-radius:8px;font-size:12px;color:#991b1b;">
        <strong>Rejected:</strong> ${escapeHtml(t.admin_comment)}</div>` : "";
  return `<div class="task">
    <div style="display:flex; justify-content:space-between; gap:8px;">
      <h4>${escapeHtml(t.title)}</h4> ${chip}
    </div>
    <div class="meta">
      <span class="chip ${t.priority?.toLowerCase() || 'medium'}">${t.priority || "Medium"}</span>
      <span>📅 ${t.deadline || "no deadline"}</span>
      ${overdue ? '<span class="chip overdue">overdue</span>' : ""}
    </div>
    <div class="desc">${escapeHtml(t.description || "")}</div>
    ${link}
    <label style="font-size:12px;color:var(--muted);">Admin notes</label>
    <textarea readonly rows="2">${escapeHtml(t.notes || "")}</textarea>
    ${rejected}
    ${canSubmit
      ? `<button class="btn btn-primary btn-sm" onclick="openSubmit('${t.id}')">
           ${t.status === "Needs Review" ? "Edit Submission" : "Mark Completed"}
         </button>`
      : `<span class="chip completed">Approved ✓</span>`}
  </div>`;
}

function statusChip(status) {
  const cls = status === "Completed" ? "completed" : status === "Needs Review" ? "review" : "pending";
  return `<span class="chip ${cls}">${status}</span>`;
}
function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

function openSubmit(id) {
  CURRENT = TASKS.find((t) => t.id === id); if (!CURRENT) return;
  PENDING_FILES = [];
  document.getElementById("submitTaskId").value = CURRENT.id;
  document.getElementById("submitTitle").textContent = `Submit: ${CURRENT.title}`;
  document.getElementById("submitDesc").textContent = CURRENT.description || "—";
  document.getElementById("submitRef").innerHTML = CURRENT.reference_link
    ? `<a href="${CURRENT.reference_link}" target="_blank" rel="noopener">${CURRENT.reference_link}</a>` : "—";
  document.getElementById("submitAdminNotes").value = CURRENT.notes || "";
  document.getElementById("submitMyNotes").value = (CURRENT.notes_user || CURRENT._my_notes || "");
  document.getElementById("submitMyLink").value = "";
  document.getElementById("submitFiles").value = "";
  document.getElementById("submitFilesList").textContent = "";
  const existing = CURRENT.attachments || [];
  document.getElementById("existingAttachments").innerHTML = existing.length
    ? existing.map((a) => `<a href="${a.url}" target="_blank" rel="noopener">${escapeHtml(a.name)}</a>`).join("")
    : `<span style="font-size:12px;color:var(--muted);">None yet</span>`;
  document.getElementById("submitMsg").textContent = "";
  document.getElementById("submitModal").classList.add("open");
}
window.openSubmit = openSubmit;

async function submitTask(e) {
  e.preventDefault();
  if (!CURRENT) return;
  const msg = document.getElementById("submitMsg");
  const myNotes = document.getElementById("submitMyNotes").value.trim();
  const myLink = document.getElementById("submitMyLink").value.trim();
  msg.className = "msg"; msg.textContent = "Uploading & saving…";
  try {
    const uploaded = [];
    for (const f of PENDING_FILES) uploaded.push(await Auth.uploadFile(f, ME.id));
    if (myLink) uploaded.push({ name: myLink, url: myLink, type: "link", size: 0 });
    const attachments = [...(CURRENT.attachments || []), ...uploaded];
    const notes = (CURRENT.notes ? CURRENT.notes + "\n\n---\nUser notes:\n" : "") + myNotes;
    const { error } = await Auth.client.from("tasks").update({
      notes, attachments, status: "Needs Review",
    }).eq("id", CURRENT.id);
    if (error) throw error;
    document.getElementById("submitModal").classList.remove("open");
    toast("Submitted for review ✓", "success");
    await loadTasks();
  } catch (err) {
    msg.className = "msg error";
    msg.textContent = err.message || "Submit failed";
  }
}
