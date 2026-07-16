// Idempotent seed script.
//   node seed.js
// Creates 2 admins, 3 users and a set of demo tasks.
// Safe to run multiple times: skips anything that already exists.

require("dotenv").config();
const { admin } = require("./utils/supabase");

const DEMO_USERS = [
  { name: "John Admin",    email: "admin1@taskmanager.com", password: "Admin@123", role: "admin" },
  { name: "Sarah Admin",   email: "admin2@taskmanager.com", password: "Admin@123", role: "admin" },
  { name: "Alice Johnson", email: "alice@taskmanager.com",  password: "User@123",  role: "user"  },
  { name: "Bob Smith",     email: "bob@taskmanager.com",    password: "User@123",  role: "user"  },
  { name: "Charlie Brown", email: "charlie@taskmanager.com",password: "User@123",  role: "user"  },
];

const DEMO_TASKS = [
  // Alice
  { assignee: "alice@taskmanager.com", title: "Complete HTML Portfolio",
    description: "Build a personal portfolio page using semantic HTML.",
    reference_link: "https://developer.mozilla.org/en-US/docs/Web/HTML",
    notes: "Use semantic tags. Deploy on GitHub Pages when done.",
    days: 5, status: "Pending", priority: "Medium" },
  { assignee: "alice@taskmanager.com", title: "Watch JavaScript Tutorial",
    description: "Watch the JS crash course and summarise it.",
    reference_link: "https://javascript.info/",
    notes: "Write a short summary in the notes area.",
    days: 3, status: "Needs Review", priority: "Low" },
  { assignee: "alice@taskmanager.com", title: "Read Express Documentation",
    description: "Read the routing + middleware chapters.",
    reference_link: "https://expressjs.com/",
    notes: "Try building a hello-world route.",
    days: 7, status: "Completed", priority: "Medium" },

  // Bob
  { assignee: "bob@taskmanager.com", title: "Design Login Page",
    description: "Design a clean login page in Figma.",
    reference_link: "https://www.figma.com/",
    notes: "Blue accent, white background.",
    days: 4, status: "Pending", priority: "High" },
  { assignee: "bob@taskmanager.com", title: "Database Schema Review",
    description: "Review the current tasks table schema.",
    reference_link: "https://supabase.com/docs/guides/database",
    notes: "Suggest indexes and constraints.",
    days: 2, status: "Needs Review", priority: "Medium" },

  // Charlie
  { assignee: "charlie@taskmanager.com", title: "API Testing using Postman",
    description: "Create a Postman collection for every endpoint.",
    reference_link: "https://www.postman.com/",
    notes: "Export the collection and attach it.",
    days: 6, status: "Pending", priority: "Medium" },
  { assignee: "charlie@taskmanager.com", title: "CSS Dashboard Design",
    description: "Design a responsive dashboard layout.",
    reference_link: "https://css-tricks.com/",
    notes: "Card layout, soft shadows.",
    days: 8, status: "Pending", priority: "Low" },
  { assignee: "charlie@taskmanager.com", title: "Prepare Project Documentation",
    description: "Write the README and project-info files.",
    reference_link: "https://www.markdownguide.org/",
    notes: "Cover installation, deployment, workflow.",
    days: 10, status: "Completed", priority: "High" },
];

async function upsertUser(u) {
  // Look up by email in profiles first.
  const { data: existing } = await admin
    .from("profiles").select("*").eq("email", u.email).maybeSingle();
  if (existing) {
    console.log(`✓ user exists: ${u.email}`);
    return existing;
  }

  const { data: created, error } = await admin.auth.admin.createUser({
    email: u.email,
    password: u.password,
    email_confirm: true,
    user_metadata: { name: u.name, role: u.role },
  });
  if (error) {
    // Auth user may already exist even if profile doesn't — try to find by listing.
    if (String(error.message).toLowerCase().includes("already")) {
      const { data: list } = await admin.auth.admin.listUsers();
      const found = list.users.find((x) => x.email === u.email);
      if (found) {
        await admin.from("profiles").upsert({
          id: found.id, name: u.name, email: u.email, role: u.role,
        });
        console.log(`✓ linked profile: ${u.email}`);
        return { id: found.id, ...u };
      }
    }
    throw error;
  }

  await admin.from("profiles").upsert({
    id: created.user.id, name: u.name, email: u.email, role: u.role,
  });
  console.log(`+ created: ${u.email}`);
  return { id: created.user.id, ...u };
}

async function seedTasks(profilesByEmail, adminId) {
  for (const t of DEMO_TASKS) {
    const assignee = profilesByEmail[t.assignee];
    if (!assignee) continue;

    const { data: existing } = await admin
      .from("tasks")
      .select("id")
      .eq("title", t.title)
      .eq("assigned_to", assignee.id)
      .maybeSingle();
    if (existing) {
      console.log(`✓ task exists: ${t.title} → ${t.assignee}`);
      continue;
    }

    const deadline = new Date();
    deadline.setDate(deadline.getDate() + t.days);

    await admin.from("tasks").insert({
      title: t.title,
      description: t.description,
      reference_link: t.reference_link,
      notes: t.notes,
      deadline: deadline.toISOString().slice(0, 10),
      status: t.status,
      priority: t.priority,
      assigned_to: assignee.id,
      assigned_by: adminId,
    });
    console.log(`+ task: ${t.title} → ${t.assignee}`);
  }
}

(async () => {
  try {
    const profilesByEmail = {};
    for (const u of DEMO_USERS) {
      const p = await upsertUser(u);
      profilesByEmail[u.email] = p;
    }
    const adminId = profilesByEmail["admin1@taskmanager.com"].id;
    await seedTasks(profilesByEmail, adminId);
    console.log("\nSeed complete ✔");
    process.exit(0);
  } catch (e) {
    console.error("Seed failed:", e);
    process.exit(1);
  }
})();