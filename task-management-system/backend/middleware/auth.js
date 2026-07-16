// Verifies the Supabase access token from the Authorization header
// and attaches { user, profile, token } to req.

const { admin } = require("../utils/supabase");

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: "Missing bearer token" });

    const { data, error } = await admin.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: "Invalid or expired token" });
    }

    const { data: profile, error: pErr } = await admin
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();
    if (pErr) return res.status(401).json({ error: "Profile not found" });

    req.user = data.user;
    req.profile = profile;
    req.token = token;
    next();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Auth check failed" });
  }
}

function requireAdmin(req, res, next) {
  if (req.profile?.role !== "admin") {
    return res.status(403).json({ error: "Admin only" });
  }
  next();
}

module.exports = { requireAuth, requireAdmin };