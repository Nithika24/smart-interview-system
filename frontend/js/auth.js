function showTab(tab) {
  document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(tab + '-tab').classList.add('active');
  event.target.classList.add('active');
  hideMsg();
}

function showMsg(text, type) {
  const el = document.getElementById('auth-msg');
  el.textContent = text;
  el.className = 'auth-msg ' + type;
}

function hideMsg() {
  const el = document.getElementById('auth-msg');
  el.className = 'auth-msg';
  el.textContent = '';
}

function handleLogin() {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  if (!email || !password) { showMsg('Please fill in all fields.', 'error'); return; }

  const users = JSON.parse(localStorage.getItem('interview_users') || '[]');
  const user = users.find(u => u.email === email && u.password === password);

  if (!user) {
    const demoUser = { name: email.split('@')[0], email, password, role: 'Software Engineer', joinDate: new Date().toISOString() };
    users.push(demoUser);
    localStorage.setItem('interview_users', JSON.stringify(users));
    localStorage.setItem('current_user', JSON.stringify(demoUser));
    showMsg('Welcome! Demo account created.', 'success');
    setTimeout(() => window.location.href = 'pages/interview.html', 1000);
    return;
  }

  localStorage.setItem('current_user', JSON.stringify(user));
  showMsg('Login successful! Redirecting...', 'success');
  setTimeout(() => window.location.href = 'pages/interview.html', 800);
}

function handleSignup() {
 
if (password.length < 6) {
  showMsg('Password must be at least 6 characters.', 'error');
  return;
}

// With this:
const passwordError = validatePassword(password);
if (passwordError) {
  showMsg(passwordError, 'error');
  return;
}
}
function validatePassword(password) {
  if (password.length < 8) {
    return 'Password must be at least 8 characters.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter (A-Z).';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must contain at least one number (0-9).';
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    return 'Password must contain at least one special character (!@#$%^&*...).';
  }
  return null; // null means valid
}
function checkStrength(password) {
  const toggle = (id, test) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (test) {
      el.classList.add('pass');
      el.textContent = '✓ ' + el.textContent.slice(2);
    } else {
      el.classList.remove('pass');
      el.textContent = '✗ ' + el.textContent.slice(2);
    }
  };
  toggle('rule-length',  password.length >= 8);
  toggle('rule-upper',   /[A-Z]/.test(password));
  toggle('rule-number',  /[0-9]/.test(password));
  toggle('rule-special', /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password));
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const activeTab = document.querySelector('.auth-form.active');
    if (activeTab?.id === 'login-tab') handleLogin();
    else if (activeTab?.id === 'signup-tab') handleSignup();
  }
});