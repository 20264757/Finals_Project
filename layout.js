/* Shared header, footer, dark mode + text-size controls, mobile menu, username dialog. */
(function () {
  var esc = CC.esc;
  var page = document.body.getAttribute('data-nav') || '';
  var links = [['forums.html', 'Forums', 'forums'], ['advocates.html', 'Advocates', 'advocates'], ['resources.html', 'Resources', 'resources'], ['guidelines.html', 'Guidelines', 'guidelines']];

  var logo = '<span class="logo" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></span>';
  var nav = links.map(function (l) { return '<a href="' + l[0] + '"' + (l[2] === page ? ' aria-current="page"' : '') + '>' + l[1] + '</a>'; }).join('');

  /* The account buttons are built by a function so they can be refreshed after a quick sign-in. */
  function accountHTML() {
    var user = CC.session();
    var isMod = user && CC.role(user) === 'moderator';
    return user
      ? (isMod ? '<a class="btn secondary sm" href="moderator.html">Moderator</a>' : '') +
        '<a class="btn secondary sm" href="profile.html#notifications" aria-label="Notification preferences"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg></a>' +
        '<a class="avatar" href="profile.html" title="Profile and settings" aria-label="Profile and settings for ' + esc(user) + '">' + esc(user.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || '?') + '</a><button class="btn secondary sm" id="signout" type="button">Sign out</button>'
      : '<a class="btn secondary sm" href="login.html">Log in</a><a class="btn sm" href="signup.html">Sign up</a>';
  }

  var header = '<a class="skip" href="#main">Skip to main content</a><header class="site-header"><div class="wrap bar">' +
    '<a class="brand" href="index.html">' + logo + 'CareCircle</a>' +
    '<button class="btn secondary sm menu-btn" id="menu-btn" type="button" aria-expanded="false" aria-controls="nav">Menu</button>' +
    '<nav class="nav" id="nav" aria-label="Main">' + nav + '</nav>' +
    '<div class="tools"><button class="btn secondary sm" id="darkmode" type="button" aria-pressed="false" aria-label="Dark mode" title="Dark mode"></button>' +
    '<button class="btn secondary sm" id="textsize" type="button" aria-pressed="false" aria-label="Larger text"><span aria-hidden="true">A</span><strong aria-hidden="true">A</strong></button>' +
    '<span class="account-area" id="account-area">' + accountHTML() + '</span></div></div></header>';

  var footer = '<footer class="site-footer"><div class="wrap"><div class="row"><div><a class="brand" href="index.html">' + logo + 'CareCircle</a><p class="small">A safe, supportive online community for people living with rare and chronic illnesses.</p></div>' +
    '<nav aria-label="Footer"><a href="guidelines.html">Community guidelines</a><a href="privacy.html">Privacy</a><a href="accessibility.html">Accessibility</a><a href="contact.html">Contact</a></nav></div>' +
    '<hr style="border:0;border-top:1px solid var(--line);margin:1rem 0">' +
    '<p class="small">Peer support, not medical advice. If you need urgent help, contact your local emergency services.</p>' +
    '<p class="small">\u00a9 2026 CareCircle. All names and discussions shown are fictional.</p>' +
    '<p class="small">Made by Kenshee Dampilag for Finals Project HUMCOM IDA7</p></div></footer>';

  document.body.insertAdjacentHTML('afterbegin', header);
  document.body.insertAdjacentHTML('beforeend', footer);

  // mobile menu
  var mb = document.getElementById('menu-btn'), nv = document.getElementById('nav');
  mb.addEventListener('click', function () { var o = nv.classList.toggle('open'); mb.setAttribute('aria-expanded', o); });

  // dark mode (remembered; follows the device setting until the person chooses)
  var root = document.documentElement, dm = document.getElementById('darkmode');
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var moon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var sun = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function isDark() { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : !!(mq && mq.matches); }
  function paintTheme() { var d = isDark(); dm.setAttribute('aria-pressed', d); dm.innerHTML = d ? sun : moon; }
  dm.addEventListener('click', function () {
    var next = isDark() ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('carecircle:theme', next); } catch (e) {}
    paintTheme();
  });
  if (mq) { if (mq.addEventListener) mq.addEventListener('change', paintTheme); else if (mq.addListener) mq.addListener(paintTheme); }
  paintTheme();

  // text size (remembered)
  var ts = document.getElementById('textsize');
  function setLarge(on) { root.classList.toggle('large', on); ts.setAttribute('aria-pressed', on); try { localStorage.setItem('carecircle:large', on ? '1' : '0'); } catch (e) {} }
  var saved = null; try { saved = localStorage.getItem('carecircle:large'); } catch (e) {}
  if (saved === '1') setLarge(true);
  ts.addEventListener('click', function () { setLarge(!root.classList.contains('large')); });

  // sign out (delegated so it keeps working after the account area is refreshed)
  var area = document.getElementById('account-area');
  area.addEventListener('click', function (e) {
    if (!e.target.closest('#signout')) return;
    CC.signOut();
    if (/profile|moderator/.test(location.pathname)) location.href = 'index.html'; else location.reload();
  });
  CC.refreshAccount = function () { area.innerHTML = accountHTML(); };

  // toast
  CC.toast = function (msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3200);
  };

  // Quick username prompt for first-time posters. Full accounts are on signup.html / login.html.
  CC.ensureUser = function () {
    return new Promise(function (resolve) {
      var u = CC.session(); if (u) return resolve(u);
      var d = document.createElement('dialog');
      d.setAttribute('aria-labelledby', 'u-title');
      d.innerHTML = '<h2 id="u-title">Choose a username</h2><p class="muted">Use a username, not your real name. This demo keeps it in your browser only. Already have an account? <a href="login.html">Log in</a>.</p>' +
        '<label for="u-name">Username</label><input id="u-name" type="text" maxlength="24" autocomplete="off"><p class="field-error" id="u-err" hidden></p>' +
        '<div class="row" style="justify-content:flex-end;margin-top:1rem"><button class="btn secondary" type="button" id="u-cancel">Cancel</button><button class="btn" type="button" id="u-ok">Continue</button></div>';
      document.body.appendChild(d); d.showModal();
      var inp = d.querySelector('#u-name'), err = d.querySelector('#u-err');
      function done(v) { d.close(); d.remove(); resolve(v); }
      d.querySelector('#u-cancel').onclick = function () { done(null); };
      d.addEventListener('cancel', function () { d.remove(); resolve(null); });
      d.querySelector('#u-ok').onclick = function () {
        var v = inp.value.trim();
        if (!/^[A-Za-z0-9_\-]{3,24}$/.test(v)) { err.hidden = false; err.textContent = 'Use 3 to 24 letters, numbers, hyphens or underscores.'; inp.focus(); return; }
        // nameTaken covers accounts, staff, advocates and every existing member, so nobody can post as someone else.
        if (CC.nameTaken(v)) { err.hidden = false; err.textContent = 'That username is taken or reserved. Please choose another, or log in.'; inp.focus(); return; }
        CC.signIn(v); CC.refreshAccount(); done(v);
      };
      inp.focus();
    });
  };
})();
