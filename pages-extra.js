/* Page logic for: guidelines, advocates, advocate, resources, login, signup, profile, moderator, contact. */
(function () {
  var esc = CC.esc, page = document.body.getAttribute('data-page'), q = new URLSearchParams(location.search);
  function $(s, r) { return (r || document).querySelector(s); }
  function show(el, msg) { el.hidden = false; el.textContent = msg; }
  function download(name, text, type) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  function safeNext() { var n = q.get('next') || ''; return /^[a-z\-]+\.html(\?[\w=&\-]*)?$/i.test(n) ? n : 'index.html'; }
  function pwToggle(btn, input) {
    btn.addEventListener('click', function () {
      var on = input.type === 'password'; input.type = on ? 'text' : 'password';
      btn.textContent = on ? 'Hide' : 'Show'; btn.setAttribute('aria-pressed', on);
    });
  }

  /* ---------- Guidelines + report form ---------- */
  if (page === 'guidelines') {
    var rules = [['Lead with kindness', 'There is a person behind every post. Listen with empathy; no harassment, discrimination, shaming or personal attacks.'],
      ['Share experience, not medical advice', 'Tell us what helped you, not what someone else should say or stop taking. No diagnoses, treatment instructions or claims of a cure.'],
      ['Protect your privacy\u2014and others\u2019', 'Use a username. Don\u2019t share addresses, contact details, private messages or someone else\u2019s health information without permission.'],
      ['Respect every journey', 'Symptoms, identities and care choices differ. Avoid comparisons, pressure or judging how someone manages their condition.'],
      ['Keep the community free of promotion', 'No spam, fundraising, product sales or undisclosed commercial links. Share credible sources and be clear about your own experience.'],
      ['Report concerns; don\u2019t escalate', 'Use Report if something feels unsafe. Avoid arguments or reposting harmful content. Our team will review the concern privately.']];
    $('#rules').innerHTML = rules.map(function (r, i) { return '<li class="card"><span class="chip">0' + (i + 1) + '</span> <h3 style="display:inline;margin-left:.5rem">' + esc(r[0]) + '</h3><p class="muted" style="margin:.5rem 0 0">' + esc(r[1]) + '</p></li>'; }).join('');
    var dlg = $('#reportdlg');
    $('#rform').addEventListener('submit', function (e) {
      e.preventDefault();
      var reason = $('#reason').value, link = $('#link').value.trim(), detail = $('#rdetail').value.trim(), err = $('#rerr');
      if (!reason) { show(err, 'Choose a reason so moderators know what to look for.'); $('#reason').focus(); return; }
      err.hidden = true;
      var m = link.match(/[?&]id=(t\d+)/);
      CC.addReport({ thread: m ? m[1] : null, item: null, reason: reason, detail: detail, link: link, email: $('#remail').value.trim(), reporter: CC.session() || 'guest', excerpt: detail });
      $('#rform').reset(); dlg.showModal(); $('#rback').focus();
    });
    $('#rback').onclick = function () { dlg.close(); };
    $('#rclose').onclick = function () { dlg.close(); };
  }

  /* ---------- Advocates directory ---------- */
  if (page === 'advocates') {
    var all = CC.advocates();
    function uniq(k, multi) { var o = []; all.forEach(function (a) { [].concat(a[k]).forEach(function (v) { if (o.indexOf(v) === -1) o.push(v); }); }); return o.sort(); }
    function fill(id, label, vals) { $(id).innerHTML = '<option value="">' + label + '</option>' + vals.map(function (v) { return '<option>' + esc(v) + '</option>'; }).join(''); }
    fill('#fcond', 'All conditions', uniq('condition')); fill('#flang', 'All languages', uniq('languages')); fill('#forg', 'All organizations', uniq('org'));
    function drawAdv() {
      var c = $('#fcond').value, l = $('#flang').value, o = $('#forg').value;
      var list = all.filter(function (a) { return (!c || a.condition === c) && (!l || a.languages.indexOf(l) !== -1) && (!o || a.org === o); });
      $('#acount').textContent = list.length + (list.length === 1 ? ' patient advocate' : ' patient advocates');
      $('#agrid').innerHTML = list.length ? list.map(function (a) {
        return '<article class="card"><div class="row" style="justify-content:space-between"><span class="avatar coral" style="width:56px;height:56px;font-size:1.1rem" aria-hidden="true">' + esc(a.name.split(' ').map(function (w) { return w[0]; }).join('')) + '</span><span class="badge advocate">Patient advocate</span></div>' +
          '<h3 style="margin-top:.75rem">' + esc(a.name) + '</h3><p style="margin:0;color:var(--brand-dark);font-weight:600;font-size:1rem">' + esc(a.focus) + '</p><p class="small">' + esc(a.org) + '</p>' +
          '<p class="muted">' + esc(a.blurb) + '</p><p class="small">' + esc(a.languages.join(' \u00b7 ')) + '</p>' +
          '<div class="row"><a class="btn sm" href="advocate.html?id=' + esc(a.id) + '&ask=1">Ask a question</a><a href="advocate.html?id=' + esc(a.id) + '">View profile \u2192</a></div></article>';
      }).join('') : '<p class="empty">No advocates match those filters. Try choosing All conditions or All languages.</p>';
    }
    ['#fcond', '#flang', '#forg'].forEach(function (s) { $(s).addEventListener('change', drawAdv); });
    drawAdv();
  }

  /* ---------- Advocate profile ---------- */
  if (page === 'advocate') {
    var a = CC.advocate(q.get('id'));
    if (!a) { $('#main').innerHTML = '<div class="wrap section"><h1>Advocate not found</h1><p><a href="advocates.html">Back to all advocates</a></p></div>'; return; }
    document.title = a.name + ' \u2013 CareCircle';
    $('#crumb').innerHTML = '<a href="index.html">Home</a> / <a href="advocates.html">Advocates</a> / ' + esc(a.name);
    $('#aname').textContent = a.name; $('#afocus').textContent = a.focus; $('#aorg').textContent = a.org + ' \u00b7 ' + a.languages.join(' \u00b7 ');
    $('#aabout').innerHTML = a.bio.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
    $('#aexp').innerHTML = a.expertise.map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join(' ');
    $('#ashares').innerHTML = a.shares.map(function (s) { return '<li class="card" style="margin-top:.75rem"><strong>' + esc(s.t) + '</strong><br><span class="muted">' + esc(s.d) + '</span><br><span class="small">' + esc(s.k) + '</span></li>'; }).join('');
    var mine = CC.threads().filter(function (t) { return t.author === a.name && !t.anon; }); // anonymous posts stay anonymous
    var answers = mine.map(function (t) { return { t: t, text: t.body.split('\n')[0] }; });
    CC.threads().forEach(function (t) { t.replies.forEach(function (r) { if (r.author === a.name) answers.push({ t: t, text: r.body.split('\n')[0] }); }); });
    $('#aanswers').innerHTML = answers.length ? answers.slice(0, 4).map(function (x) { return '<a class="card thread-link" href="thread.html?id=' + esc(x.t.id) + '" style="margin-top:.75rem"><strong>' + esc(x.t.title) + '</strong><br><span class="muted">\u201c' + esc(x.text.slice(0, 140)) + '\u201d</span></a>'; }).join('') : '<p class="muted">No public answers yet.</p>';
    var d = $('#askdlg');
    function openAsk() { $('#askstep1').hidden = false; $('#askstep2').hidden = true; d.showModal(); $('#askq').focus(); }
    $('#askbtn').onclick = openAsk; $('#askbtn2').onclick = openAsk;
    $('#askcancel').onclick = function () { d.close(); }; $('#askdone').onclick = function () { d.close(); };
    $('#asksend').onclick = function () {
      var v = $('#askq').value.trim(); if (v.length < 10) { show($('#askerr'), 'Write a sentence or two so the advocate can help.'); $('#askq').focus(); return; }
      $('#askerr').hidden = true; CC.addMessage({ to: a.id, from: CC.session() || 'guest', body: v }); $('#askq').value = '';
      $('#askstep1').hidden = true; $('#askstep2').hidden = false; $('#askdone').focus();
    };
    if (q.get('ask')) openAsk();
  }

  /* ---------- Resources ---------- */
  if (page === 'resources') {
    var res = CC.resources(), cat = 'All resources';
    var cats = ['All resources'].concat(res.map(function (r) { return r.cat; }).filter(function (c, i, ar) { return ar.indexOf(c) === i; }));
    function drawRes() {
      $('#rchips').innerHTML = cats.map(function (c) { return '<button type="button" class="chip" aria-pressed="' + (c === cat) + '">' + esc(c) + '</button>'; }).join('');
      $('#rgrid').innerHTML = res.filter(function (r) { return cat === 'All resources' || r.cat === cat; }).map(function (r) {
        var link = r.ext ? '<a href="' + esc(r.ext) + '" target="_blank" rel="noopener">Read resource on ' + esc(r.src) + ' <span class="sr-only">(opens in a new tab)</span>\u2197</a>' : '<button class="btn secondary sm readres" type="button" data-id="' + esc(r.id) + '">Read resource</button>';
        return '<article class="card"><span class="chip">' + esc(r.cat) + '</span><h3 style="margin-top:.6rem">' + esc(r.title) + '</h3><p class="muted">' + esc(r.desc) + '</p><p class="small">' + esc(r.src) + ' \u00b7 ' + esc(r.mins) + '</p>' + link + '</article>';
      }).join('');
    }
    $('#rchips').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { cat = b.textContent; drawRes(); } });
    $('#rgrid').addEventListener('click', function (e) {
      var b = e.target.closest('.readres'); if (!b) return;
      var r = res.filter(function (x) { return x.id === b.dataset.id; })[0];
      $('#restitle').textContent = r.title; $('#resbody').innerHTML = r.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '<p class="small">General information only, not medical advice. Talk to your care team about personal health questions.</p>';
      $('#resdlg').showModal();
    });
    $('#resclose').onclick = function () { $('#resdlg').close(); };
    $('#guides').innerHTML = CC.guides().map(function (g) {
      return '<article class="card"><h3 style="font-size:1.1rem">' + esc(g.title) + '</h3><p class="small">Printable \u00b7 ' + g.pages + ' pages</p><button class="btn secondary dl" type="button" data-id="' + esc(g.id) + '" style="width:100%">Download guide</button></article>';
    }).join('');
    $('#guides').addEventListener('click', function (e) {
      var b = e.target.closest('.dl'); if (!b) return;
      var g = CC.guides().filter(function (x) { return x.id === b.dataset.id; })[0];
      download(g.id + '.txt', g.text); CC.toast('Guide downloaded.');
    });
    drawRes();
  }

  /* ---------- Log in ---------- */
  if (page === 'login') {
    pwToggle($('#pwtoggle'), $('#pw'));
    try { var flash = sessionStorage.getItem('carecircle:flash'); if (flash) { sessionStorage.removeItem('carecircle:flash'); CC.toast(flash); } } catch (e) {}
    $('#resetdemo').addEventListener('click', function () {
      if (!confirm('Reset all demo forum data in this browser?')) return;
      CC.reset();
      try { sessionStorage.setItem('carecircle:flash', 'Demo data has been reset.'); } catch (e) {}
      location.reload();
    });
    $('#loginform').addEventListener('submit', function (e) {
      e.preventDefault();
      var id = $('#uid').value.trim(), pw = $('#pw').value;
      if (!id || !pw) { show($('#lerr'), 'Enter your email or username and your password.'); return; }
      var r = CC.login(id, pw);
      if (r.error) { show($('#lerr'), r.error); $('#pw').value = ''; $('#pw').focus(); return; }
      location.href = safeNext();
    });
  }

  /* ---------- Sign up ---------- */
  if (page === 'signup') {
    pwToggle($('#pwtoggle'), $('#pw'));
    $('#signupform').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!$('#agree').checked) { show($('#serr'), 'Please agree to the community guidelines to join.'); $('#agree').focus(); return; }
      var r = CC.register($('#uname').value.trim(), $('#email').value.trim(), $('#pw').value);
      if (r.error) { show($('#serr'), r.error); return; }
      location.href = safeNext();
    });
  }

  /* ---------- Profile & settings ---------- */
  if (page === 'profile') {
    var me = CC.session(), root = $('#profile');
    if (!me) { root.innerHTML = '<div class="card"><h2>Please log in</h2><p class="muted">You need to be signed in to see your profile and settings.</p><a class="btn" href="login.html?next=profile.html">Log in</a></div>'; return; }
    var acc = CC.account(me), st = CC.settings(me);
    function sw(id, label, hint, on) { return '<div class="switch-row"><div><label for="' + id + '">' + label + '</label><span class="small">' + hint + '</span></div><span class="switch"><input type="checkbox" role="switch" id="' + id + '"' + (on ? ' checked' : '') + '></span></div>'; }
    root.innerHTML =
      '<div class="profile-grid"><aside class="stack"><div class="card" style="text-align:center"><span class="avatar" style="width:72px;height:72px;font-size:1.4rem" aria-hidden="true">' + esc(me.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase()) + '</span><h2 style="font-size:1.25rem;margin-top:.5rem">' + esc(me) + '</h2><span class="badge moderator">' + (CC.role(me) === 'moderator' ? 'Moderator' : 'Member') + '</span></div>' +
      '<nav class="card" aria-label="Settings sections"><p><a href="#account">Profile &amp; account</a></p><p><a href="#privacy">Privacy settings</a></p><p><a href="#notifications">Notification preferences</a></p><p><a href="#myposts">My posts</a></p><button class="btn secondary sm" id="so2" type="button">Sign out</button></nav>' +
      '<div class="card" style="background:var(--pale)"><h3>Your privacy matters</h3><p class="small" style="color:var(--text)">Your email is never shown publicly. A username helps keep your personal life private.</p><a href="privacy.html">Read our privacy policy</a></div></aside>' +
      '<div class="stack"><form class="card" id="account" novalidate><h2 style="font-size:1.4rem">Profile &amp; account</h2>' +
      '<label for="p-user">Username</label><input id="p-user" type="text" value="' + esc(me) + '" readonly aria-describedby="p-user-h"><p class="help" id="p-user-h">Usernames can\u2019t be changed in this prototype.</p>' +
      (acc ? '<label for="p-email">Email address \u00b7 Private</label><input id="p-email" type="email" value="' + esc(acc.email) + '">' : '<p class="help">You\u2019re using a quick username without an email. <a href="signup.html">Create an account</a> to keep your settings.</p>') +
      '<label for="p-bio" style="margin-top:1rem">About me (optional)</label><textarea id="p-bio" style="min-height:100px">' + esc(st.bio) + '</textarea><p class="help">Avoid your full name, location or other identifying details in your public profile.</p><p class="field-error" id="perr" hidden></p><button class="btn" type="submit">Save profile</button></form>' +
      '<section class="card" id="privacy"><h2 style="font-size:1.4rem">Privacy settings</h2>' + sw('s-show', 'Show my profile to members', 'Let signed-in members see your bio and posts.', st.showProfile) + sw('s-online', 'Show my online status', 'Let others see when you\u2019re active.', st.showOnline) + sw('s-dm', 'Allow direct messages', 'Receive messages from other members.', st.dms) + '<p class="small">Your posts are visible within the community even if your profile is hidden.</p></section>' +
      '<section class="card" id="notifications"><h2 style="font-size:1.4rem">Notification preferences</h2>' + sw('s-rep', 'Replies to my posts', 'Know when someone joins your conversation.', st.replies) + sw('s-men', 'Mentions', 'Be notified when someone mentions you.', st.mentions) + sw('s-dig', 'Weekly email digest', 'A gentle roundup from your circles.', st.digest) + '<p class="small">Safety and account emails are always sent when needed.</p><div style="text-align:right"><button class="btn" id="saveprefs" type="button">Save preferences</button></div></section>' +
      '<section id="myposts"><h2 style="font-size:1.4rem">My posts</h2><div class="stack" id="mylist"></div></section>' +
      '<section class="card"><h3>Taking a break?</h3><p class="muted">You can pause notifications at any time, or request a copy of your data before leaving.</p><div class="row" style="justify-content:flex-start"><button class="btn secondary" id="dlmine" type="button">Download my data</button><button class="btn danger" id="delacc" type="button">Delete my account</button></div></section></div></div>' +
      '<dialog id="deldlg" aria-labelledby="deltitle"><h2 id="deltitle">Delete your account?</h2><p>This removes your account and settings. Your posts stay but show \u201cFormer member\u201d. This can\u2019t be undone.</p><div class="row" style="justify-content:flex-end"><button class="btn secondary" id="delno" type="button">Keep my account</button><button class="btn danger" id="delyes" type="button">Delete account</button></div></dialog>';
    $('#so2').onclick = function () { CC.signOut(); location.href = 'index.html'; };
    $('#account').addEventListener('submit', function (e) {
      e.preventDefault();
      if (acc) { var em = $('#p-email').value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { show($('#perr'), 'Enter a valid email address, like you@example.com.'); $('#p-email').focus(); return; } CC.setEmail(me, em); }
      $('#perr').hidden = true; CC.setSettings(me, { bio: $('#p-bio').value.trim() }); CC.toast('Profile saved.');
    });
    $('#saveprefs').onclick = function () {
      CC.setSettings(me, { showProfile: $('#s-show').checked, showOnline: $('#s-online').checked, dms: $('#s-dm').checked, replies: $('#s-rep').checked, mentions: $('#s-men').checked, digest: $('#s-dig').checked });
      CC.toast('Preferences saved.');
    };
    var posts = CC.myThreads(me);
    $('#mylist').innerHTML = posts.length ? posts.slice(0, 5).map(function (t) { return '<a class="card thread-link" href="thread.html?id=' + esc(t.id) + '"><strong>' + esc(t.title) + '</strong><br><span class="small">' + CC.ago(t.ts) + ' \u00b7 ' + t.replies.length + ' replies</span></a>'; }).join('') : '<p class="muted">You haven\u2019t posted yet. <a href="forums.html">Find a community</a> to start.</p>';
    $('#dlmine').onclick = function () { download('carecircle-my-data.json', JSON.stringify(CC.exportData(me), null, 2), 'application/json'); };
    $('#delacc').onclick = function () { $('#deldlg').showModal(); };
    $('#delno').onclick = function () { $('#deldlg').close(); };
    $('#delyes').onclick = function () { CC.deleteAccount(me); location.href = 'index.html'; };
  }

  /* ---------- Moderator dashboard ---------- */
  if (page === 'moderator') {
    var mod = CC.session(), mroot = $('#moderator');
    if (!mod || CC.role(mod) !== 'moderator') {
      mroot.innerHTML = '<div class="card"><h2>Moderator access required</h2><p class="muted">This screen is for moderators. In this prototype the check happens in the browser, so a real site would enforce it on a server.</p><a class="btn" href="login.html?next=moderator.html">Log in as a moderator</a></div>'; return;
    }
    var filter = 'open', showLog = false;
    var ACTIONS = { approve: 'approved (post kept, no action)', hide: 'post hidden', delete: 'post deleted', warn: 'member warned' };
    function labelCls(r) { return r === 'Medical misinformation' || r === 'Promotional content' ? 'advocate' : 'moderator'; }
    function drawMod() {
      var open = CC.reports('open'), done = CC.reports('resolved'), today = done.filter(function (r) { return r.resolved && Date.now() - r.resolved.ts < 864e5; }).length;
      var members = CC.members(), newM = members.filter(function (m) { return Date.now() - m.joined < 864e5; }).length, mods = members.filter(function (m) { return m.role === 'moderator'; }).length;
      $('#stats').innerHTML = [['Open reports', open.length], ['Resolved today', today], ['New members', newM + ' in 24 hours'], ['Active moderators', mods]].map(function (s) { return '<div class="card"><p class="small" style="margin:0">' + s[0] + '</p><p style="font-size:2rem;font-weight:700;margin:0">' + esc(String(s[1]).split(' ')[0]) + '</p><p class="small" style="margin:0">' + esc(String(s[1]).split(' ').slice(1).join(' ')) + '</p></div>'; }).join('');
      $('#mtabs').innerHTML = [['open', 'Open reports (' + open.length + ')'], ['resolved', 'Resolved (' + done.length + ')']].map(function (t) { return '<button type="button" class="chip" data-f="' + t[0] + '" aria-pressed="' + (filter === t[0]) + '">' + t[1] + '</button>'; }).join(' ');
      var list = filter === 'open' ? open : done;
      $('#queue').innerHTML = list.length ? list.map(function (r) {
        var link = r.thread && CC.thread(r.thread) ? '<a href="thread.html?id=' + esc(r.thread) + '">View post &amp; context \u2192</a>' : '<span class="small">No linked post</span>';
        var act = filter === 'open' ? '<span class="row"><button class="btn sm act" title="Keep the post and close the report" data-a="approve" data-id="' + esc(r.id) + '" type="button">Approve</button><button class="btn secondary sm act" title="Take the post out of view while it is reviewed" data-a="hide" data-id="' + esc(r.id) + '" type="button">Hide</button><button class="btn danger sm act" title="Remove the post" data-a="delete" data-id="' + esc(r.id) + '" type="button">Delete</button><button class="btn secondary sm act" title="Add a warning to the member" data-a="warn" data-id="' + esc(r.id) + '" type="button">Warn</button></span>' : '<span class="small">Resolved: <strong>' + esc(ACTIONS[r.resolved.action] || r.resolved.action) + '</strong> by ' + esc(r.resolved.by) + '</span>';
        return '<article class="card"><div class="row"><div class="meta"><span class="avatar">' + esc(r.author.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase()) + '</span><div><strong>' + esc(r.author) + '</strong><br>' + esc(r.where) + '</div></div><span class="meta"><span class="badge ' + labelCls(r.reason) + '">' + esc(r.reason) + '</span> ' + r.count + (r.count === 1 ? ' report' : ' reports') + ' \u00b7 ' + CC.ago(r.ts) + '</span></div><p style="margin:.75rem 0 .25rem"><strong>\u201c' + esc(r.excerpt) + '\u201d</strong></p><p class="small">' + esc(r.detail || '') + '</p><div class="row">' + link + act + '</div></article>';
      }).join('') : '<p class="empty">' + (filter === 'open' ? 'No open reports. Thank you for helping keep CareCircle kind and safe.' : 'Nothing resolved yet.') + '</p>';
      $('#members').innerHTML = members.map(function (m) { return '<tr><th scope="row" style="text-align:left">' + esc(m.name) + '</th><td>' + (m.role === 'advocate' ? '<span class="badge advocate">Patient advocate</span>' : m.role === 'moderator' ? '<span class="badge moderator">Moderator</span>' : 'Member') + '</td><td>' + new Date(m.joined).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }) + '</td><td>' + esc(m.status) + '</td><td>' + m.reports + '</td><td>' + m.warnings + '</td></tr>'; }).join('');
      $('#logbox').hidden = !showLog;
      $('#loglist').innerHTML = CC.log().length ? CC.log().map(function (l) { return '<li>' + CC.ago(l.ts) + ': ' + esc(l.by) + ' chose <strong>' + esc(ACTIONS[l.action] || l.action) + '</strong> for a report about ' + esc(l.author) + '.</li>'; }).join('') : '<li>No moderation actions yet.</li>';
    }
    $('#mtabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { filter = b.dataset.f; drawMod(); } });
    $('#queue').addEventListener('click', function (e) { var b = e.target.closest('.act'); if (!b) return; CC.resolveReport(b.dataset.id, b.dataset.a, mod); CC.toast('Report resolved: ' + (ACTIONS[b.dataset.a] || b.dataset.a) + '.'); drawMod(); });
    $('#logbtn').onclick = function () { showLog = !showLog; drawMod(); };
    drawMod();
  }

  /* ---------- Contact ---------- */
  if (page === 'contact') {
    $('#cform').addEventListener('submit', function (e) {
      e.preventDefault();
      var em = $('#cemail').value.trim(), msg = $('#cmsg').value.trim(), err = $('#cerr');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { show(err, 'Enter a valid email address so we can reply.'); $('#cemail').focus(); return; }
      if (msg.length < 10) { show(err, 'Write a sentence or two so we know how to help.'); $('#cmsg').focus(); return; }
      err.hidden = true; CC.addMessage({ to: 'team', from: em, body: msg }); $('#cform').hidden = true; $('#cdone').hidden = false; $('#cdone').focus();
    });
  }
})();
