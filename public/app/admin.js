/* Admin dashboard logic — tabs, hash routing, filters, pagination */

let ME = null;
let USERS = [];
let TASKS = [];
let REVIEW_TASK = null;
let CURRENT_PAGE = 1;
const PAGE_SIZE = 5;

const TAB_META = {
  dashboard: { title: "Admin Dashboard", hash: "#/admin-dashboard" },
  users:     { title: "Users",           hash: "#/admin-users" },
  review:    { title: "Task Review",     hash: "#/admin-reviews" },
};

init();

async function init() {
  ME = await Auth.requireRole("admin");
  if (!ME) return;
  document.getElementById("userTag").textContent = `${ME.name} · admin`;
  document.getElementById("logoutBtn").addEventListener("click", () => Auth.signOut());

  // Tab switching
  document.querySelectorAll(".nav-item[data-tab]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      showTab(el.dataset.tab);
    });
  });
  window.addEventListener("hashchange", syncTabFromHash);

  // Filters
  document.getElementById("statusFilter").addEventListener("change", () => { CURRENT_PAGE = 1; renderTasks(); });
  document.getElementById("userFilter").addEventListener("change", () => { CURRENT_PAGE = 1; renderTasks(); });
  document.getElementById("searchInput").addEventListener("input", () => { CURRENT_PAGE = 1; renderTasks(); });
  document.getElementById("dashUserFilter").addEventListener("change", renderDashUserStats);

  document.getElementById("assignForm").addEventListener("submit", submitAssign);
  document.getElementById("approveBtn").addEventListener("click", () => review("Completed"));
  document.getElementById("rejectBtn").addEventListener("click", () => review("Pending"));

  await loadAll();
  syncTabFromHash();
}

function syncTabFromHash() {
  const h = window.location.hash;
  const tab = Object.keys(TAB_META).find((k) => TAB_META[k].hash === h) || "dashboard";
  showTab(tab, /*fromHash*/ true);
}

function showTab(tab, fromHash = false) {
  const meta = TAB_META[tab]; if (!meta) return;
  if (!fromHash && window.location.hash !== meta.hash) {
    window.location.hash = meta.hash;
    return;
  }
  document.querySelectorAll(".tab-section").forEach((s) => {
    s.style.display = s.dataset.section === tab ? "" : "none";
  });
  document.querySelectorAll(".nav-item[data-tab]").forEach((el) => {
    el.classList.toggle("active", el.dataset.tab === tab);
  });
  document.getElementById("pageTitle").textContent = meta.title;
}

async function loadAll() {
  const [{ data: users }, { data: tasks }] = await Promise.all([
    Auth.client.from("profiles").select("*").order("created_at", { ascending: true }),
    Auth.client.from("tasks")
      .select("*, assignee:profiles!tasks_assigned_to_fkey(id,name,email)")
      .order("created_at", { ascending: false }),
  ]);
  USERS = users || [];
  TASKS = tasks || [];
  populateUserFilters();
  renderStats();
  renderDashUserStats();
  renderRecent();
  renderUsers();
  renderTasks();
}

function populateUserFilters() {
  const opts = `<option value="">All users</option>` +
    USERS.filter((u) => u.role === "user")
      .map((u) => `<option value="${u.id}">${escapeHtml(u.name)}</option>`).join("");
  const uf = document.getElementById("userFilter");
  const df = document.getElementById("dashUserFilter");
  const prev1 = uf.value, prev2 = df.value;
  uf.innerHTML = opts; df.innerHTML = opts;
  uf.value = prev1; df.value = prev2;
}

function renderStats() {
  const total = TASKS.length;
  const completed = TASKS.filter((t) => t.status === "Completed").length;
  const pending = TASKS.filter((t) => t.status === "Pending").length;
  const rev = TASKS.filter((t) => t.status === "Needs Review").length;
  const overdue = TASKS.filter((t) => t.deadline && new Date(t.deadline) < new Date() && t.status !== "Completed").length;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  const admins = USERS.filter((u) => u.role === "admin").length;
  const usersOnly = USERS.filter((u) => u.role === "user").length;
  const highPri = TASKS.filter((t) => t.priority === "High").length;
  const avgPerUser = usersOnly ? (total / usersOnly).toFixed(1) : "0";

  const cards = [
    { label: "Total Users", value: USERS.length, sub: `${admins} admins · ${usersOnly} users` },
    { label: "Total Tasks", value: total, sub: `${highPri} high priority` },
    { label: "Completed", value: completed, sub: `${percent}% completion` },
    { label: "Pending", value: pending, sub: "awaiting user action" },
    { label: "Needs Review", value: rev, sub: "awaiting admin" },
    { label: "Overdue", value: overdue, sub: overdue ? "action needed" : "on track" },
    { label: "Avg / User", value: avgPerUser, sub: "tasks per user" },
    { label: "Completion", value: `${percent}%`, sub: `${completed}/${total} done` },
  ];
  document.getElementById("dashboard").innerHTML = cards.map((c) =>
    `<div class="card"><div class="label">${c.label}</div>
      <div class="value">${c.value}</div>
      <div class="sub">${c.sub || ""}</div></div>`).join("");
}

function renderDashUserStats() {
  const uid = document.getElementById("dashUserFilter").value;
  const scoped = uid ? TASKS.filter((t) => t.assigned_to === uid) : TASKS;
  const scope = uid ? (USERS.find((u) => u.id === uid)?.name || "user") : "All users";
  const total = scoped.length;
  const completed = scoped.filter((t) => t.status === "Completed").length;
  const pending = scoped.filter((t) => t.status === "Pending").length;
  const rev = scoped.filter((t) => t.status === "Needs Review").length;
  const overdue = scoped.filter((t) => t.deadline && new Date(t.deadline) < new Date() && t.status !== "Completed").length;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  const cards = [
    { label: `Scope`, value: scope, sub: uid ? "single user" : "aggregate" },
    { label: "Total", value: total },
    { label: "Completed", value: completed },
    { label: "Pending", value: pending },
    { label: "Needs Review", value: rev },
    { label: "Overdue", value: overdue },
    { label: "Completion", value: `${percent}%` },
  ];
  document.getElementById("dashUserStats").innerHTML = cards.map((c) =>
    `<div class="card"><div class="label">${c.label}</div>
      <div class="value" style="font-size:${typeof c.value === 'string' && c.value.length > 6 ? '16px' : '26px'};">${escapeHtml(c.value)}</div>
      <div class="sub">${c.sub || ""}</div></div>`).join("");
}

function renderRecent() {
  const recent = [...TASKS].sort((a, b) =>
    new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at)
  ).slice(0, 8);
  document.getElementById("recentBody").innerHTML = recent.map((t) => `
    <tr>
      <td>${escapeHtml(t.title)}</td>
      <td>${escapeHtml(t.assignee?.name || "—")}</td>
      <td>${statusChip(t.status)}</td>
      <td style="color:var(--muted);font-size:12px;">${t.updated_at ? new Date(t.updated_at).toLocaleString() : "—"}</td>
    </tr>`).join("") || `<tr><td colspan="4" style="text-align:center;color:var(--muted);">No activity.</td></tr>`;
}

function renderUsers() {
  document.getElementById("userCount").textContent = USERS.length;
  const rows = USERS.map((u) => {
    const taskCount = TASKS.filter((t) => t.assigned_to === u.id).length;
    const done = TASKS.filter((t) => t.assigned_to === u.id && t.status === "Completed").length;
    const assignBtn = u.role === "user"
      ? `<button class="btn btn-primary btn-sm" onclick="openAssign('${u.id}','${escape(u.name)}')">Assign Task</button>`
      : `<span class="chip low">—</span>`;
    return `<tr>
      <td>${escapeHtml(u.name)}</td><td>${escapeHtml(u.email)}</td>
      <td><span class="chip ${u.role === "admin" ? "high" : "medium"}">${u.role}</span></td>
      <td>${taskCount}</td><td>${done}</td><td>${assignBtn}</td>
    </tr>`;
  });
  document.getElementById("usersBody").innerHTML = rows.join("") ||
    `<tr><td colspan="6" style="text-align:center;color:var(--muted);">No users yet.</td></tr>`;
}

function renderTasks() {
  const status = document.getElementById("statusFilter").value;
  const uid = document.getElementById("userFilter").value;
  const q = document.getElementById("searchInput").value.trim().toLowerCase();
  let list = TASKS;
  if (status) list = list.filter((t) => t.status === status);
  if (uid) list = list.filter((t) => t.assigned_to === uid);
  if (q) list = list.filter((t) =>
    (t.title || "").toLowerCase().includes(q) ||
    (t.assignee?.name || "").toLowerCase().includes(q));

  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  if (CURRENT_PAGE > totalPages) CURRENT_PAGE = totalPages;
  const start = (CURRENT_PAGE - 1) * PAGE_SIZE;
  const pageItems = list.slice(start, start + PAGE_SIZE);

  document.getElementById("tasksBody").innerHTML = pageItems.map((t) => {
    const chip = statusChip(t.status);
    const overdue = t.deadline && new Date(t.deadline) < new Date() && t.status !== "Completed";
    return `<tr>
      <td>${escapeHtml(t.assignee?.name || "—")}</td>
      <td>${escapeHtml(t.title)}</td>
      <td><span class="chip ${t.priority?.toLowerCase() || "medium"}">${t.priority || "Medium"}</span></td>
      <td>${t.deadline || "—"} ${overdue ? '<span class="chip overdue">overdue</span>' : ""}</td>
      <td>${chip}</td>
      <td class="row-actions">
        <button class="btn btn-outline btn-sm" onclick="openReview('${t.id}')">Review</button>
        <button class="btn btn-danger btn-sm" onclick="deleteTask('${t.id}')">Delete</button>
      </td>
    </tr>`;
  }).join("") || `<tr><td colspan="6" style="text-align:center;color:var(--muted);">No tasks match.</td></tr>`;

  renderPagination(list.length, totalPages);
}

function renderPagination(total, totalPages) {
  const el = document.getElementById("pagination");
  if (total <= PAGE_SIZE) { el.innerHTML = ""; return; }
  let html = `<span class="page-info">Showing ${(CURRENT_PAGE-1)*PAGE_SIZE + 1}–${Math.min(total, CURRENT_PAGE*PAGE_SIZE)} of ${total}</span>`;
  html += `<button class="page-btn" ${CURRENT_PAGE === 1 ? "disabled" : ""} onclick="gotoPage(${CURRENT_PAGE-1})">‹ Prev</button>`;
  for (let i = 1; i <= totalPages; i++) {
    html += `<button class="page-btn ${i === CURRENT_PAGE ? "active" : ""}" onclick="gotoPage(${i})">${i}</button>`;
  }
  html += `<button class="page-btn" ${CURRENT_PAGE === totalPages ? "disabled" : ""} onclick="gotoPage(${CURRENT_PAGE+1})">Next ›</button>`;
  el.innerHTML = html;
}
window.gotoPage = (p) => { CURRENT_PAGE = p; renderTasks(); };

function statusChip(status) {
  const cls = status === "Completed" ? "completed" : status === "Needs Review" ? "review" : "pending";
  return `<span class="chip ${cls}">${status}</span>`;
}
function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

// ---------- Assign ----------
function openAssign(userId, userName) {
  document.getElementById("assignForm").reset();
  document.getElementById("assignTo").value = userId;
  document.getElementById("assignToName").textContent = unescape(userName);
  document.getElementById("assignMsg").textContent = "";
  document.getElementById("assignModal").classList.add("open");
}
window.openAssign = openAssign;

async function submitAssign(e) {
  e.preventDefault();
  const payload = {
    title: document.getElementById("taskTitle").value.trim(),
    description: document.getElementById("taskDesc").value.trim() || null,
    reference_link: document.getElementById("taskRef").value.trim() || null,
    notes: document.getElementById("taskNotes").value.trim() || null,
    deadline: document.getElementById("taskDeadline").value || null,
    priority: document.getElementById("taskPriority").value,
    status: "Pending",
    assigned_to: document.getElementById("assignTo").value,
    assigned_by: ME.id,
  };
  const msg = document.getElementById("assignMsg");
  msg.className = "msg"; msg.textContent = "Saving…";
  const { error } = await Auth.client.from("tasks").insert(payload);
  if (error) { msg.className = "msg error"; msg.textContent = error.message; return; }
  document.getElementById("assignModal").classList.remove("open");
  toast("Task assigned ✓", "success");
  await loadAll();
}

// ---------- Review ----------
async function openReview(id) {
  REVIEW_TASK = TASKS.find((t) => t.id === id);
  if (!REVIEW_TASK) return;
  const attachments = REVIEW_TASK.attachments || [];
  const attHtml = attachments.length
    ? `<div class="attachments">${attachments.map((a) =>
        `<a href="${a.url}" target="_blank" rel="noopener">${escapeHtml(a.name)}</a>`).join("")}</div>`
    : `<div style="color:var(--muted); font-size:13px;">No attachments</div>`;
  document.getElementById("reviewBody").innerHTML = `
    <div class="field"><label>Task</label><div><strong>${escapeHtml(REVIEW_TASK.title)}</strong></div></div>
    <div class="field"><label>Assignee</label><div>${escapeHtml(REVIEW_TASK.assignee?.name || "—")}</div></div>
    <div class="field"><label>Status</label>${statusChip(REVIEW_TASK.status)}</div>
    <div class="field"><label>Description</label><div>${escapeHtml(REVIEW_TASK.description || "—")}</div></div>
    <div class="field"><label>Reference Link</label>
      <div>${REVIEW_TASK.reference_link
        ? `<a href="${REVIEW_TASK.reference_link}" target="_blank" rel="noopener">${escapeHtml(REVIEW_TASK.reference_link)}</a>`
        : "—"}</div></div>
    <div class="field"><label>Notes</label>
      <textarea readonly rows="3">${escapeHtml(REVIEW_TASK.notes || "")}</textarea></div>
    <div class="field"><label>User Attachments</label>${attHtml}</div>
    <div class="field"><label>Admin Comment (for rejection)</label>
      <textarea id="reviewComment" rows="2" placeholder="What's missing?">${escapeHtml(REVIEW_TASK.admin_comment || "")}</textarea></div>`;
  document.getElementById("reviewModal").classList.add("open");
}
window.openReview = openReview;

async function review(newStatus) {
  if (!REVIEW_TASK) return;
  const comment = document.getElementById("reviewComment")?.value.trim() || null;
  const { error } = await Auth.client.from("tasks")
    .update({ status: newStatus, admin_comment: comment }).eq("id", REVIEW_TASK.id);
  if (error) { toast(error.message, "error"); return; }
  document.getElementById("reviewModal").classList.remove("open");
  toast(newStatus === "Completed" ? "Approved ✓" : "Sent back to user", "success");
  await loadAll();
}

async function deleteTask(id) {
  if (!confirm("Delete this task?")) return;
  const { error } = await Auth.client.from("tasks").delete().eq("id", id);
  if (error) { toast(error.message, "error"); return; }
  toast("Deleted", "success");
  await loadAll();
}
window.deleteTask = deleteTask;
