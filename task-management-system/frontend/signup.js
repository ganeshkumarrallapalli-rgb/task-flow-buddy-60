/* Signup page logic */

const form = document.getElementById("signupForm");
const msgEl = document.getElementById("msg");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const confirm = document.getElementById("confirm").value;
  const role = document.getElementById("role").value;

  msgEl.className = "msg";

  if (password !== confirm) {
    msgEl.className = "msg error";
    msgEl.textContent = "Passwords do not match";
    return;
  }
  msgEl.textContent = "Creating account…";

  try {
    await Auth.signUp(name, email, password, role);
    msgEl.className = "msg success";
    msgEl.textContent = "Account created! Redirecting to login…";
    setTimeout(() => (location.href = "login.html"), 1200);
  } catch (err) {
    msgEl.className = "msg error";
    msgEl.textContent = err.message || "Signup failed";
  }
});