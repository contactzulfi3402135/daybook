// Session handling, shared by the landing/auth pages and the app shell.

function currentUser() {
  var email = localStorage.getItem(SESSION_KEY);
  if (!email) return null;
  var db = loadDB();
  return findUser(db, email);
}

function setSession(email) {
  localStorage.setItem(SESSION_KEY, email);
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

function signUp(name, email, password) {
  email = (email || '').trim().toLowerCase();
  var db = loadDB();
  if (findUser(db, email)) {
    return { error: 'That email already has an account. Try logging in.' };
  }
  var user = {
    id: uid('usr'),
    name: name.trim(),
    email: email,
    pass: scramble(password),
    demo: false,
    data: blankData(name.trim())
  };
  db.users.push(user);
  saveDB(db);
  setSession(email);
  return { user: user };
}

function logIn(email, password) {
  email = (email || '').trim().toLowerCase();
  var db = loadDB();
  var user = findUser(db, email);
  if (!user || user.pass !== scramble(password)) {
    return { error: 'Email or password doesn\'t match. Check both and try again.' };
  }
  setSession(email);
  return { user: user };
}

function logInDemo() {
  var db = loadDB();
  var user = seedDemoUser(db);
  setSession(user.email);
  return user;
}

function logOut() {
  clearSession();
  window.location.href = 'index.html';
}

// Persist the signed-in user's data after any change.
function persistUser(user) {
  var db = loadDB();
  for (var i = 0; i < db.users.length; i++) {
    if (db.users[i].email === user.email) db.users[i] = user;
  }
  saveDB(db);
}
