/* Admin dashboard logic */

let ME = null;
let USERS = [];
let TASKS = [];
let REVIEW_TASK = null;

init();

async function init() {
  ME = await Auth.requireRole("admin");
  if (!ME) return;
  document.getElementById("userTag").textContent = `${ME.name} · admin`;
  document.getElementById("logoutBtn").addEventListener("click", () => Auth.signOut());
  document.getElementById("statusFilter").addEventListener("change", renderTasks);
  document.getElementById("searchInput").addEventListener("input", renderTasks);
  document.getElementById("assignForm").addEventListener("submit", submitAssign);
  document.getElementById("approveBtn").addEventListener("click", () => review("Completed"));
  document.getElementById("rejectBtn").addEventListener("click", () => review("Pending"));
  await loadAll();
}

async function loadAll() {
  const [{ data: users }, { data: tasks }] = await Promise.all([
    Auth.client.from("profiles").select("*").order("created_at", { ascending: true }),
    Auth.client
      .from("tasks")
      .select("*, assignee:profiles!tasks_assigned_to_fkey(id,name,email)")
      .order("created_at", { ascending: false }),
  ]);
  USERS = users || [];
  TASKS = tasks || [];
  renderStats();
  renderUsers();
  renderTasks();
}

function renderStats() {
  const total = TASKS.length;
  const completed = TASKS.filter((t) => t.status === "Completed").length;
  const pending = TASKS.filter((t) => t.status === "Pending").length;
  const review = TASKS.filter((t) => t.status === "Needs Review").length;
  const overdue = TASKS.filter(
    (t) => t.deadline && new Date(t.deadline) < new Date() && t.status !== "Completed"
  ).length;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  const admins = USERS.filter((u) => u.role === "admin").length;
  const users = USERS.filter((u) => u.role === "user").length;

  const cards = [
    { label: "Total Users", value: USERS.length, sub: `${admins} admins · ${users} users` },
    { label: "Total Tasks", value: total },
    { label: "Completed", value: completed },
    { label: "Pending", value: pending },
    { label: "Needs Review", value: review },
    { label: "Overdue", value: overdue },
    { label: "Completion", value: `${percent}%` },
  ];
  document.getElementById("dashboard").innerHTML = cards
    .map((c) => `<div class="card"><div class="label">${c.label}</div>
      <div class="value">${c.value}</div>
      <div class="sub">${c.sub || ""}</div></div>`)
    .join("");
}

function renderUsers() {
  document.getElementById("userCount").textContent = USERS.length;
  const rows = USERS.map((u) => {
    const taskCount = TASKS.filter((t) => t.assigned_to === u.id).length;
    const done = TASKS.filter((t) => t.assigned_to === u.id && t.status === "Completed").length;
    const assignBtn =
      u.role === "user"
        ? `<button class="btn btn-primary btn-sm" onclick="openAssign('${u.id}','${escape(u.name)}')">Assign Task</button>`
        : `<span class="chip low">—</span>`;
    return `<tr>
      <td>${u.name}</td><td>${u.email}</td>
      <td><span class="chip ${u.role === "admin" ? "high" : "medium"}">${u.role}</span></td>
      <td>${taskCount}</td><td>${done}</td>
      <td>${assignBtn}</td>
    </tr>`;
  });
  document.getElementById("usersBody").innerHTML = rows.join("") ||
    `<tr><td colspan="6" style="text-align:center;color:var(--muted);">No users yet.</td></tr>`;
}

function renderTasks() {
  const status = document.getElementById("statusFilter").value;
  const q = document.getElementById("searchInput").value.trim().toLowerCase();
  let list = TASKS;
  if (status) list = list.filter((t) => t.status === status);
  if (q) list = list.filter((t) =>
    (t.title || "").toLowerCase().includes(q) ||
    (t.assignee?.name || "").toLowerCase().includes(q)
  );

  document.getElementById("tasksBody").innerHTML = list.map((t) => {
    const chip = statusChip(t.status);
    const overdue =
      t.deadline && new Date(t.deadline) < new Date() && t.status !== "Completed";
    return `<tr>
      <td>${t.assignee?.name || "—"}</td>
      <td>${escapeHtml(t.title)}</td>
      <td><span class="chip ${t.priority?.toLowerCase() || "medium"}">${t.priority || "Medium"}</span></td>
      <td>${t.deadline || "—"} ${overdue ? '<span class="chip overdue">overdue</span>' : ""}</td>
      <td>${chip}</td>
      <td class="row-actions">
        <button class="btn btn-outline btn-sm" onclick="openReview('${t.id}')">Review</button>
        <button class="btn btn-danger btn-sm" onclick="deleteTask('${t.id}')">Delete</button>
      </td>
    </tr>`;
  }).join("") ||
    `<tr><td colspan="6" style="text-align:center;color:var(--muted);">No tasks match.</td></tr>`;
}

function statusChip(status) {
  const cls = status === "Completed" ? "completed" :
              status === "Needs Review" ? "review" : "pending";
  return `<span class="chip ${cls}">${status}</span>`;
}
function escapeHtml(s) {
  return String(s || "").replace(/[&<>"']/g, (c) => (
    { "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

// ---------- Assign flow ----------
function openAssign(userId, userName) {
  document.getElementById("assignTo").value = userId;
  document.getElementById("assignToName").textContent = unescape(userName);
  document.getElementById("assignForm").reset();
  document.getElementById("assignTo").value = userId;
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

// ---------- Review flow ----------
async function openReview(id) {
  REVIEW_TASK = TASKS.find((t) => t.id === id);
  if (!REVIEW_TASK) return;
  const attachments = REVIEW_TASK.attachments || [];
  const attHtml = attachments.length
    ? `<div class="attachments">${attachments.map(a =>
        `<a href="${a.url}" target="_blank" rel="noopener">${escapeHtml(a.name)}</a>`).join("")}</div>`
    : `<div style="color:var(--muted); font-size:13px;">No attachments</div>`;

  document.getElementById("reviewBody").innerHTML = `
    <div class="field"><label>Task</label><div><strong>${escapeHtml(REVIEW_TASK.title)}</strong></div></div>
    <div class="field"><label>Assignee</label><div>${REVIEW_TASK.assignee?.name || "—"}</div></div>
    <div class="field"><label>Status</label>${statusChip(REVIEW_TASK.status)}</div>
    <div class="field"><label>Description</label><div>${escapeHtml(REVIEW_TASK.description || "—")}</div></div>
    <div class="field"><label>Reference Link</label>
      <div>${REVIEW_TASK.reference_link
        ? `<a href="${REVIEW_TASK.reference_link}" target="_blank" rel="noopener">${REVIEW_TASK.reference_link}</a>`
        : "—"}</div></div>
    <div class="field"><label>Admin Notes</label>
      <textarea readonly rows="3">${escapeHtml(REVIEW_TASK.notes || "")}</textarea></div>
    <div class="field"><label>User Attachments</label>${attHtml}</div>
    <div class="field"><label>Admin Comment (for rejection)</label>
      <textarea id="reviewComment" rows="2" placeholder="What's missing?">${escapeHtml(REVIEW_TASK.admin_comment || "")}</textarea></div>
  `;
  document.getElementById("reviewModal").classList.add("open");
}
window.openReview = openReview;

async function review(newStatus) {
  if (!REVIEW_TASK) return;
  const comment = document.getElementById("reviewComment")?.value.trim() || null;
  const patch = { status: newStatus, admin_comment: comment };
  const { error } = await Auth.client.from("tasks").update(patch).eq("id", REVIEW_TASK.id);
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