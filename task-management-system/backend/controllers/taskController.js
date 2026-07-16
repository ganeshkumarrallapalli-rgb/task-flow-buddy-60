const { admin } = require("../utils/supabase");

// GET /tasks — admin sees all, users see their own
exports.list = async (req, res) => {
  try {
    const isAdmin = req.profile.role === "admin";
    let query = admin
      .from("tasks")
      .select("*, assignee:profiles!tasks_assigned_to_fkey(id,name,email)")
      .order("created_at", { ascending: false });
    if (!isAdmin) query = query.eq("assigned_to", req.profile.id);

    const { data, error } = await query;
    if (error) throw error;
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to list tasks" });
  }
};

// POST /tasks (admin) — { title, description, reference_link, notes, deadline, priority, assigned_to }
exports.create = async (req, res) => {
  try {
    const {
      title, description, reference_link, notes,
      deadline, priority, assigned_to,
    } = req.body || {};
    if (!title || !assigned_to)
      return res.status(400).json({ error: "title and assigned_to are required" });

    const { data, error } = await admin
      .from("tasks")
      .insert({
        title,
        description: description || null,
        reference_link: reference_link || null,
        notes: notes || null,
        deadline: deadline || null,
        priority: priority || "Medium",
        status: "Pending",
        assigned_to,
        assigned_by: req.profile.id,
      })
      .select()
      .single();
    if (error) throw error;
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to create task" });
  }
};

// PUT /tasks/:id — status transitions + notes/attachments
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const isAdmin = req.profile.role === "admin";
    const patch = {};
    const allowedForUser = ["notes", "attachments", "status"];
    const allowedForAdmin = [
      "title", "description", "reference_link", "notes",
      "deadline", "priority", "status", "admin_comment",
      "assigned_to", "attachments",
    ];
    const allowed = isAdmin ? allowedForAdmin : allowedForUser;
    for (const k of allowed) {
      if (k in req.body) patch[k] = req.body[k];
    }

    // For users, enforce valid status transitions.
    if (!isAdmin && patch.status && patch.status !== "Needs Review") {
      return res.status(403).json({ error: "Users can only submit tasks for review" });
    }

    // Fetch existing to enforce ownership for users.
    const { data: existing, error: exErr } = await admin
      .from("tasks").select("*").eq("id", id).single();
    if (exErr) return res.status(404).json({ error: "Task not found" });
    if (!isAdmin && existing.assigned_to !== req.profile.id) {
      return res.status(403).json({ error: "Not your task" });
    }

    const { data, error } = await admin
      .from("tasks").update(patch).eq("id", id).select().single();
    if (error) throw error;
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to update task" });
  }
};

// DELETE /tasks/:id  (admin only)
exports.remove = async (req, res) => {
  try {
    const { error } = await admin.from("tasks").delete().eq("id", req.params.id);
    if (error) throw error;
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to delete task" });
  }
};