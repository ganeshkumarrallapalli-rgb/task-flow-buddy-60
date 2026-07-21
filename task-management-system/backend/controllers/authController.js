const { admin } = require("../utils/supabase");

// POST /signup { name, email, password, role }
exports.signup = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: "name, email and password are required" });
    }
    // Public signup always creates a regular user. Admins are provisioned via seed/SQL.
    const finalRole = "user";

    // Create the auth user (email confirmed so demo works immediately).
    const { data: created, error: cErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name, role: finalRole },
    });
    if (cErr) return res.status(400).json({ error: cErr.message });

    // Mirror into profiles.
    const { error: pErr } = await admin.from("profiles").upsert({
      id: created.user.id,
      name,
      email,
      role: finalRole,
    });
    if (pErr) return res.status(400).json({ error: pErr.message });

    res.json({ ok: true, user: { id: created.user.id, email, name, role: finalRole } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Signup failed" });
  }
};

// POST /login { email, password }
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: "email and password required" });

    const { data, error } = await admin.auth.signInWithPassword({ email, password });
    if (error) return res.status(401).json({ error: error.message });

    const { data: profile } = await admin
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();

    res.json({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      user: data.user,
      profile,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Login failed" });
  }
};

// POST /logout — Supabase JWTs are stateless; client just drops the token.
exports.logout = async (_req, res) => {
  res.json({ ok: true });
};