/* User dashboard logic */

let ME = null;
let TASKS = [];
let CURRENT = null;
let PENDING_FILES = [];

init();

async function init() {
  ME = await Auth.requireRole("user");
  if (!ME) return;
  document.getElementById("userTag").textContent = `${ME.name} · user`;
  document.getElementById("logoutBtn").addEventListener("click", () => Auth.signOut());
  document.getElementById("statusFilter").addEventListener("change", renderTasks);
  document.getElementById("submitForm").addEventListener("submit", submitTask);
  document.getElementById("submitFiles").addEventListener("change", (e) => {
    PENDING_FILES = Array.from(e.target.files || []);
    document.getElementById("submitFilesList").textContent =
      PENDING_FILES.map(f => f.name).join(", ") || "";
  });
  await loadTasks();
}

async function loadTasks() {
  const { data, error } = await Auth.client
    .from("tasks").select("*")
    .eq("assigned_to", ME.id)
    .order("created_at", { ascending: false });
  if (error) { toast(error.message, "error"); return; }
  TASKS = data || [];
  renderStats();
  renderTasks();
}

function renderStats() {
  const total = TASKS.length;
  const completed = TASKS.filter((t) => t.status === "Completed").length;
  const pending = TASKS.filter((t) => t.status === "Pending").length;
  const review = TASKS.filter((t) => t.status === "Needs Review").length;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  const cards = [
    { label: "Assigned", value: total },
    { label: "Completed", value: completed },
    { label: "Pending", value: pending },
    { label: "Needs Review", value: review },
    { label: "Completion", value: `${percent}%` },
  ];
  document.getElementById("dashboard").innerHTML = cards
    .map((c) => `<div class="card"><div class="label">${c.label}</div>
      <div class="value">${c.value}</div></div>`).join("");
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
  const cls = status === "Completed" ? "completed" :
              status === "Needs Review" ? "review" : "pending";
  return `<span class="chip ${cls}">${status}</span>`;
}
function escapeHtml(s) {
  return String(s || "").replace(/[&<>"']/g, (c) => (
    { "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

function openSubmit(id) {
  CURRENT = TASKS.find((t) => t.id === id);
  if (!CURRENT) return;
  PENDING_FILES = [];

  document.getElementById("submitTaskId").value = CURRENT.id;
  document.getElementById("submitTitle").textContent = `Submit: ${CURRENT.title}`;
  document.getElementById("submitDesc").textContent = CURRENT.description || "—";
  document.getElementById("submitRef").innerHTML = CURRENT.reference_link
    ? `<a href="${CURRENT.reference_link}" target="_blank" rel="noopener">${CURRENT.reference_link}</a>`
    : "—";
  document.getElementById("submitAdminNotes").value = CURRENT.notes || "";
  document.getElementById("submitMyNotes").value =
    (CURRENT.notes_user || CURRENT._my_notes || "");
  document.getElementById("submitMyLink").value = "";
  document.getElementById("submitFiles").value = "";
  document.getElementById("submitFilesList").textContent = "";

  // Render existing attachments (may include prior user submissions).
  const existing = CURRENT.attachments || [];
  document.getElementById("existingAttachments").innerHTML = existing.length
    ? existing.map(a => `<a href="${a.url}" target="_blank" rel="noopener">${escapeHtml(a.name)}</a>`).join("")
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

  msg.className = "msg";
  msg.textContent = "Uploading & saving…";

  try {
    // Upload any new files to Supabase Storage.
    const uploaded = [];
    for (const f of PENDING_FILES) {
      const meta = await Auth.uploadFile(f, ME.id);
      uploaded.push(meta);
    }
    if (myLink) uploaded.push({ name: myLink, url: myLink, type: "link", size: 0 });

    const attachments = [...(CURRENT.attachments || []), ...uploaded];
    // Preserve admin notes; append user notes with a divider.
    const notes = (CURRENT.notes ? CURRENT.notes + "\n\n---\nUser notes:\n" : "") + myNotes;

    const { error } = await Auth.client.from("tasks").update({
      notes,
      attachments,
      status: "Needs Review",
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