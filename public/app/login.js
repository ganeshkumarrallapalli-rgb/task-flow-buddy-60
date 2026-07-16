/* Login page logic */

const form = document.getElementById("loginForm");
const emailEl = document.getElementById("email");
const passEl = document.getElementById("password");
const msgEl = document.getElementById("msg");

document.getElementById("fillAdmin").addEventListener("click", () => {
  emailEl.value = "admin1@taskmanager.com";
  passEl.value = "Admin@123";
});
document.getElementById("fillUser").addEventListener("click", () => {
  emailEl.value = "alice@taskmanager.com";
  passEl.value = "User@123";
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  msgEl.className = "msg";
  msgEl.textContent = "Signing in…";
  try {
    await Auth.signIn(emailEl.value.trim(), passEl.value);
    const profile = await Auth.currentProfile();
    if (!profile) throw new Error("No profile record. Run the seed script.");
    location.href = profile.role === "admin" ? "admin.html" : "user.html";
  } catch (err) {
    msgEl.className = "msg error";
    msgEl.textContent = err.message || "Login failed";
  }
});

// Already logged in? Redirect.
(async () => {
  const p = await Auth.currentProfile();
  if (p) location.href = p.role === "admin" ? "admin.html" : "user.html";
})();