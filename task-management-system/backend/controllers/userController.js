const { admin } = require("../utils/supabase");

// GET /users  (admin only) — returns every profile + task counts
exports.listUsers = async (_req, res) => {
  try {
    const { data: users, error } = await admin
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: true });
    if (error) throw error;

    const { data: tasks } = await admin.from("tasks").select("assigned_to, status");

    const counts = {};
    (tasks || []).forEach((t) => {
      counts[t.assigned_to] = counts[t.assigned_to] || { total: 0, completed: 0 };
      counts[t.assigned_to].total++;
      if (t.status === "Completed") counts[t.assigned_to].completed++;
    });

    const enriched = users.map((u) => ({
      ...u,
      task_count: counts[u.id]?.total || 0,
      completed_count: counts[u.id]?.completed || 0,
    }));

    res.json(enriched);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to list users" });
  }
};