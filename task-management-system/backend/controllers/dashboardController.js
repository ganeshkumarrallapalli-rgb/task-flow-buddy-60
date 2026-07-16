const { admin } = require("../utils/supabase");

// GET /dashboard  — returns different shapes depending on role.
exports.getDashboard = async (req, res) => {
  try {
    const isAdmin = req.profile.role === "admin";

    if (isAdmin) {
      const [{ data: users }, { data: tasks }] = await Promise.all([
        admin.from("profiles").select("id, role"),
        admin.from("tasks").select("id, status, deadline, updated_at, title, assigned_to"),
      ]);

      const totalUsers = users?.length || 0;
      const admins = users?.filter((u) => u.role === "admin").length || 0;
      const usersOnly = users?.filter((u) => u.role === "user").length || 0;
      const total = tasks?.length || 0;
      const completed = tasks?.filter((t) => t.status === "Completed").length || 0;
      const pending = tasks?.filter((t) => t.status === "Pending").length || 0;
      const review = tasks?.filter((t) => t.status === "Needs Review").length || 0;
      const overdue =
        tasks?.filter(
          (t) => t.deadline && new Date(t.deadline) < new Date() && t.status !== "Completed"
        ).length || 0;
      const percent = total ? Math.round((completed / total) * 100) : 0;

      const recent = [...(tasks || [])]
        .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
        .slice(0, 8);

      return res.json({
        totalUsers, admins, users: usersOnly,
        total, completed, pending, review, overdue, percent,
        recent,
      });
    }

    // User dashboard
    const { data: tasks } = await admin
      .from("tasks")
      .select("id, status, deadline")
      .eq("assigned_to", req.profile.id);

    const total = tasks?.length || 0;
    const completed = tasks?.filter((t) => t.status === "Completed").length || 0;
    const pending = tasks?.filter((t) => t.status === "Pending").length || 0;
    const review = tasks?.filter((t) => t.status === "Needs Review").length || 0;
    const percent = total ? Math.round((completed / total) * 100) : 0;

    res.json({ total, completed, pending, review, percent });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to load dashboard" });
  }
};