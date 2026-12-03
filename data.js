/* CareCircle data layer.
   All reads/writes go through window.CC so the storage can later be swapped
   (e.g. for Supabase) by replacing this one file. */
(function () {
  var KEY = 'carecircle:v2', SESSION = 'carecircle:session';
  var M = 60000, H = 3600000, D = 86400000, now = Date.now();
  var memory = null; // fallback if localStorage is blocked


  /* Demo-only password hash (NOT secure; a real site hashes on a server). */
  function hash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }

  var SHARES = [
    { t: 'Talking about invisible fatigue', d: 'Words and prompts for explaining changing energy to people close to you.', k: 'Conversation guide \u00b7 5 min read' },
    { t: 'Your next appointment, a little more prepared', d: 'A printable page for questions, priorities and notes for your care team.', k: 'Worksheet \u00b7 2 pages' },
    { t: 'Asking for support in everyday life', d: 'A gentle guide to naming your needs and setting boundaries.', k: 'Practical guide \u00b7 7 min read' }
  ];
  function adv(id, name, focus, org, cond, langs, blurb, expertise) {
    return { id: id, name: name, focus: focus, org: org, condition: cond, languages: langs, blurb: blurb, expertise: expertise,
      bio: ['I\u2019m a patient advocate with ' + org + '. My own lived experience taught me how much it matters to be listened to.',
            'I offer peer support and practical guidance. We can start wherever you are, with no pressure to have everything figured out.'], shares: SHARES };
  }
  var ADVOCATES = [
    adv('avery-morgan', 'Avery Morgan', 'Fibromyalgia & everyday advocacy', 'CareBridge Network', 'Fibromyalgia', ['English', 'Spanish'], 'Finding words for fatigue, preparing for appointments and asking for support.', ['Living with fibromyalgia', 'Fatigue & pacing', 'Appointment preparation', 'Self-advocacy', 'Everyday support']),
    adv('samira-patel', 'Samira Patel', 'Endometriosis & women\u2019s health', 'OpenPath Advocacy', 'Endometriosis', ['English', 'Hindi'], 'Support with appointments, everyday adjustments and navigating life with endometriosis.', ['Appointment preparation', 'Everyday adjustments', 'Talking to family']),
    adv('daniel-brooks', 'Daniel Brooks', 'ME/CFS & pacing', 'CareBridge Network', 'ME/CFS', ['English'], 'Making space for pacing, communicating changing needs and finding resources.', ['Pacing', 'Communicating needs', 'Finding resources']),
    adv('elena-rivera', 'Elena Rivera', 'Parkinson\u2019s disease', 'Everyday Access Collective', 'Parkinson\u2019s disease', ['English', 'Spanish'], 'Practical support for accessibility, work conversations and living with Parkinson\u2019s.', ['Accessibility', 'Work conversations', 'Everyday support']),
    adv('jamie-chen', 'Jamie Chen', 'Fibromyalgia & care navigation', 'OpenPath Advocacy', 'Fibromyalgia', ['English', 'Mandarin'], 'Organizing questions and helping you feel more heard in your care journey.', ['Care navigation', 'Organizing questions', 'Self-advocacy']),
    adv('maya-lewis', 'Maya Lewis', 'Chronic illness & support', 'Everyday Access Collective', 'Living with chronic illness', ['English', 'French'], 'Finding community, setting boundaries and building a circle of support.', ['Finding community', 'Setting boundaries', 'Everyday support'])
  ];

  function advByName(n) { return ADVOCATES.filter(function (a) { return a.name === n; })[0]; }

  var RESOURCES = [
    { id: 'new-diagnosis', title: 'Making sense of a new diagnosis', cat: 'Understanding your condition', desc: 'A gentle starting point for finding reliable information, asking questions and taking things one day at a time.', src: 'MedlinePlus', mins: '8 min read', ext: 'https://medlineplus.gov/' },
    { id: 'fatigue', title: 'Living with fatigue', cat: 'Daily life', desc: 'Explore pacing, rest and ways to talk about the energy you have. Find what works for you, without comparison.', src: 'CareCircle resource team', mins: '6 min read',
      body: ['Fatigue can change from day to day, and that is a real part of many long-term conditions. There is no right amount of rest to aim for.', 'Some members find it helps to notice which parts of the day feel easier and keep one or two things that matter most for those times.', 'When you talk about fatigue with friends, one example and one thing that would help (like flexible plans) can be easier than explaining everything.', 'If your fatigue is new or changing, your care team is the right place to talk about it.'] },
    { id: 'emotional', title: 'Looking after your emotional health', cat: 'Emotional wellbeing', desc: 'Support for the feelings that can come with a long-term condition, and where to find professional help.', src: 'Mind', mins: 'External resource', ext: 'https://www.mind.org.uk/' },
    { id: 'appointment', title: 'Getting ready for your next appointment', cat: 'Daily life', desc: 'Make space for your priorities with questions to ask, symptom notes and a plan for follow-up.', src: 'CareCircle resource team', mins: '5 min read',
      body: ['Start with the two or three things that matter most to you. A short list can help, especially on a low-energy day.', 'Write down any changes since your last visit in your own words, and bring a list of the questions you want answered.', 'It is fine to ask your care team to repeat or explain something. You can also bring a friend or family member to listen with you.', 'Afterwards, jot down what you agreed so you do not have to rely on memory.'] },
    { id: 'supporting', title: 'Supporting someone you care about', cat: 'For supporters', desc: 'Practical ways to listen, offer help and respect boundaries when someone is living with a health condition.', src: 'CareCircle resource team', mins: '7 min read',
      body: ['Listening without trying to fix things is often the most welcome kind of support.', 'Ask what would help instead of guessing, and be specific with offers, such as picking something up or keeping a visit short.', 'Plans may change at short notice. Letting the person know that is okay can take pressure off.', 'Look after your own wellbeing too. Supporters need rest and support as well.'] },
    { id: 'checking-info', title: 'Checking health information online', cat: 'Understanding your condition', desc: 'Learn how to look for evidence, check the source and discuss what you find with your healthcare team.', src: 'MedlinePlus', mins: 'External resource', ext: 'https://medlineplus.gov/' }
  ];
  var GUIDES = [
    { id: 'appointment-companion', title: 'Your appointment companion', pages: 6, kb: 480, text: 'YOUR APPOINTMENT COMPANION\n\nDate / time:\nWho I am seeing:\n\nThe 2-3 things that matter most to me:\n1.\n2.\n3.\n\nChanges since my last visit (in my own words):\n\nQuestions I want to ask:\n\nWhat we agreed:\n\nNext steps and follow-up:\n\nThis is a personal planning page, not medical advice.\n' },
    { id: 'symptoms-journal', title: 'My symptoms & energy journal', pages: 4, kb: 320, text: 'MY SYMPTOMS & ENERGY JOURNAL\n\nDate:\nEnergy today (1-5):\nWhat I did:\nWhat helped:\nWhat made things harder:\nNotes to share with my care team:\n\nThis is a personal journal, not medical advice.\n' },
    { id: 'invisible-symptoms', title: 'Talking about invisible symptoms', pages: 3, kb: 260, text: 'TALKING ABOUT INVISIBLE SYMPTOMS\n\nTry one example and one request:\n"This isn\'t just feeling tired. It affects what my body can do today."\n"I\'d love to see you. A short visit at home works better for me."\n\nMy own words:\n\nThis is a conversation aid, not medical advice.\n' }
  ];

  function seed() {
    var forums = [
      { id: 'fibromyalgia', name: 'Fibromyalgia', cat: 'Chronic pain', desc: 'Find understanding on the high-pain days and the quiet ones.', members: 2915, active: now - 12 * M },
      { id: 'endometriosis', name: 'Endometriosis', cat: 'Women\u2019s health', desc: 'Talk about pain, pacing and being believed.', members: 1736, active: now - 28 * M },
      { id: 'me-cfs', name: 'ME/CFS', cat: 'Energy & fatigue', desc: 'Share pacing strategies and rest without the guilt.', members: 2274, active: now - 5 * M },
      { id: 'parkinsons', name: 'Parkinson\u2019s disease', cat: 'Neurological', desc: 'Connect over movement, routines and the small wins.', members: 1483, active: now - 42 * M },
      { id: 'eds', name: 'Ehlers-Danlos syndrome', cat: 'Rare illnesses', desc: 'A rare condition doesn\u2019t mean a rare need for connection.', members: 1247, active: now - H },
      { id: 'everyday', name: 'Life with a long-term condition', cat: 'Everyday life', desc: 'Practical support, whatever your diagnosis looks like.', members: 4268, active: now - 8 * M }
    ];
    var users = {
      'Rowan': { role: 'moderator', label: 'Community team' },
      'Avery Morgan': { role: 'advocate', label: 'Fibromyalgia advocate, CareBridge Network' }
    };
    function r(id, author, ago, body, base) { return { id: id, author: author, ts: now - ago, body: body, helpBase: base, helpers: [] }; }
    var threads = [
      { id: 't1', forum: 'fibromyalgia', pinned: true, author: 'Rowan', ts: now - 2 * D, title: 'Welcome to the Fibromyalgia circle: start here',
        body: 'A few gentle guidelines to help everyone feel safe, heard and supported.\n\nShare experiences, not prescriptions. Protect your own and others\u2019 privacy. Report anything that doesn\u2019t feel safe.',
        tags: ['Community guide'], helpBase: 24, helpers: [], replies: [] },
      { id: 't2', forum: 'fibromyalgia', author: 'CedarMoon', ts: now - 12 * M, title: 'How do you explain fatigue to people who can\u2019t see it?',
        body: 'I\u2019m looking for simple ways to describe the difference between tiredness and fibromyalgia fatigue. Even after resting, I sometimes don\u2019t have the energy for plans I was looking forward to.\n\nWhen friends say \u201cwe all get tired,\u201d I\u2019m not sure what to say. What words or examples have helped you feel understood?',
        tags: ['Daily life'], helpBase: 24, helpers: [], replies: [
          r('r1', 'QuietFern', 10 * M, 'I say my energy is like a phone battery that starts the day partly charged. Rest helps, but it doesn\u2019t always bring it back to full. It also helps to be specific: \u201cI\u2019d love to see you, but a short visit at home works better today.\u201d', 12),
          r('r2', 'Avery Morgan', 7 * M, 'You don\u2019t have to prove your fatigue for it to be real. Some people find it useful to say: \u201cThis isn\u2019t just feeling sleepy. It affects what my body can do, and rest doesn\u2019t always reset it.\u201d\n\nYou could share one example and one thing that would help, like flexible plans.', 18),
          r('r3', 'Rowan', 4 * M, 'Thank you for making space for each other\u2019s experiences. Please keep suggestions personal rather than medical. If fatigue is new or changing, your care team is the right place to discuss it.', 6)
        ] },
      { id: 't3', forum: 'fibromyalgia', author: 'Avery Morgan', ts: now - 38 * M, title: 'What helps you prepare for a specialist appointment?',
        body: 'Let\u2019s share the lists, questions and little routines that help us feel more prepared.', tags: ['Appointments'], helpBase: 9, helpers: [], replies: [] },
      { id: 't4', forum: 'fibromyalgia', author: 'QuietFern', ts: now - H, title: 'A small win: I made space for rest this weekend',
        body: 'Saying no wasn\u2019t easy, but I\u2019m learning that rest counts as a plan too.', tags: ['Small wins'], helpBase: 14, helpers: [], replies: [] },
      { id: 't5', forum: 'fibromyalgia', author: 'MapleSky', ts: now - 2 * H, title: 'Weather-sensitive days: what\u2019s in your everyday bag?',
        body: 'Would love to hear your practical routines for getting out on harder weather days.', tags: ['Living with fibromyalgia'], helpBase: 5, helpers: [], replies: [] },
      { id: 't6', forum: 'fibromyalgia', author: 'RiverLight', ts: now - 3 * H, title: 'New here and taking it one day at a time',
        body: 'Recently diagnosed and mostly reading for now. It\u2019s good to know this space exists.', tags: ['Introductions'], helpBase: 11, helpers: [], replies: [] },
      { id: 't7', forum: 'me-cfs', author: 'PaceKeeper', ts: now - 20 * M, title: 'Pacing on a busy week',
        body: 'How do you decide what to drop when your energy dips mid-week?', tags: ['Pacing'], helpBase: 3, helpers: [], replies: [] },
      { id: 't8', forum: 'everyday', author: 'LanternLight', ts: now - 15 * M, title: 'Asking for help without over-explaining',
        body: 'What phrases help you ask for support at work or home?', tags: ['Daily life'], helpBase: 4, helpers: [], replies: [] }
    ];
    var members = [
      { name: 'Rowan', joined: now - 400 * D, role: 'moderator' }, { name: 'Avery Morgan', joined: now - 600 * D, role: 'advocate' },
      { name: 'CedarMoon', joined: now - 60 * D }, { name: 'RiverStone', joined: now - 30 * D }, { name: 'BrightPath', joined: now - 12 * D },
      { name: 'OakLeaf', joined: now - 20 * D }, { name: 'QuietFern', joined: now - 90 * D }, { name: 'MapleSky', joined: now - 45 * D }, { name: 'RiverLight', joined: now - 3 * D }
    ];
    var accounts = { 'Rowan': { email: 'rowan@example.com', pw: hash('carecircle-mod') }, 'CedarMoon': { email: 'cedarmoon@example.com', pw: hash('carecircle-demo') } };
    var reports = [
      { id: 'rep1', thread: null, item: null, author: 'RiverStone', where: 'Fibromyalgia \u00b7 Treatment experiences', excerpt: 'This supplement means you can stop your prescribed medication.', reason: 'Medical misinformation', count: 3, ts: now - 14 * M, status: 'open', detail: 'Reported for advice to discontinue treatment. No action taken yet.' },
      { id: 'rep2', thread: null, item: null, author: 'BrightPath', where: 'ME/CFS \u00b7 Daily life', excerpt: 'Message me to buy my recovery programme\u2014guaranteed results.', reason: 'Promotional content', count: 2, ts: now - 32 * M, status: 'open', detail: 'Reported for commercial promotion and unsupported health claims.' },
      { id: 'rep3', thread: null, item: null, author: 'OakLeaf', where: 'Endometriosis \u00b7 Support', excerpt: 'You\u2019re not trying hard enough if you still feel that way.', reason: 'Unkind or disrespectful', count: 1, ts: now - 51 * M, status: 'open', detail: 'Reported for dismissive language directed at another member.' }
    ];
    return { forums: forums, users: users, threads: threads, reports: reports, draft: null, seq: 100, members: members, accounts: accounts, settings: {}, messages: [], log: [] };
  }

  function load() {
    var base = seed();
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { var d = JSON.parse(raw); if (d.members === undefined) d.reports = base.reports.concat(d.reports || []); Object.keys(base).forEach(function (k) { if (d[k] === undefined) d[k] = base[k]; }); return d; }
    } catch (e) {}
    return memory || (memory = base);
  }
  var db = load();
  function save() {
    memory = db;
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
  }
  save();

  function uid(p) { db.seq += 1; save(); return p + db.seq; }

  var CC = {
    forums: function () { return db.forums; },
    forum: function (id) { return db.forums.filter(function (f) { return f.id === id; })[0]; },
    threads: function (forumId) { return db.threads.filter(function (t) { return !t.hidden && (!forumId || t.forum === forumId); }); },
    thread: function (id) { return db.threads.filter(function (t) { return t.id === id; })[0]; },
    /* Advocates are defined in ADVOCATES, so every one of them gets the badge even if not in db.users. */
    role: function (name) { return (db.users[name] && db.users[name].role) || (advByName(name) ? 'advocate' : 'member'); },
    roleLabel: function (name) { var a = advByName(name); return (db.users[name] && db.users[name].label) || (a ? 'Patient advocate, ' + a.org : ''); },
    helpCount: function (item) { return (item.helpBase || 0) + item.helpers.length; },
    session: function () { try { return localStorage.getItem(SESSION); } catch (e) { return null; } },
    signIn: function (name) {
      try { localStorage.setItem(SESSION, name); } catch (e) {}
      if (!db.members.some(function (m) { return m.name === name; })) { db.members.push({ name: name, joined: Date.now() }); save(); }
    },
    signOut: function () { try { localStorage.removeItem(SESSION); } catch (e) {} },
    addThread: function (t) {
      t.id = uid('t'); t.ts = Date.now(); t.helpBase = 0; t.helpers = []; t.replies = [];
      db.threads.unshift(t);
      var f = CC.forum(t.forum); if (f) f.active = t.ts;
      db.draft = null; save(); return t;
    },
    addReply: function (threadId, author, body) {
      var th = CC.thread(threadId);
      var rep = { id: uid('r'), author: author, ts: Date.now(), body: body, helpBase: 0, helpers: [] };
      th.replies.push(rep);
      var f = CC.forum(th.forum); if (f) f.active = rep.ts;
      save(); return rep;
    },
    toggleHelpful: function (threadId, replyId, user) {
      var th = CC.thread(threadId);
      var item = replyId ? th.replies.filter(function (x) { return x.id === replyId; })[0] : th;
      var i = item.helpers.indexOf(user);
      if (i === -1) item.helpers.push(user); else item.helpers.splice(i, 1);
      save(); return item;
    },
    addReport: function (rep) {
      var th = rep.thread ? CC.thread(rep.thread) : null, it = th;
      if (th && rep.item && rep.item !== th.id) it = th.replies.filter(function (x) { return x.id === rep.item; })[0] || th;
      if (it) { rep.author = it.author; rep.excerpt = it.body.slice(0, 200); rep.where = (CC.forum(th.forum) || {}).name + (th.tags[0] ? ' \u00b7 ' + th.tags[0] : ''); }
      else { rep.author = rep.author || 'Unknown'; rep.excerpt = rep.excerpt || (rep.detail || '').slice(0, 200); rep.where = rep.where || 'Reported by form'; }
      var dup = db.reports.filter(function (r) { return r.status === 'open' && r.thread && r.thread === rep.thread && r.item === rep.item; })[0];
      if (dup) { dup.count += 1; save(); return dup; }
      rep.id = uid('rep'); rep.ts = Date.now(); rep.status = 'open'; rep.count = 1; db.reports.unshift(rep); save(); return rep;
    },
    saveDraft: function (d) { db.draft = d; save(); },
    draft: function () { return db.draft; },
    reset: function () { try { localStorage.removeItem(KEY); localStorage.removeItem(SESSION); } catch (e) {} memory = null; db = seed(); save(); },

    /* ---- accounts ---- */
    nameTaken: function (n) {
      var l = n.toLowerCase();
      return Object.keys(db.accounts).concat(Object.keys(db.users), db.members.map(function (m) { return m.name; }), ADVOCATES.map(function (a) { return a.name; })).some(function (x) { return x.toLowerCase() === l; });
    },
    hasAccount: function (n) { return Object.keys(db.accounts).some(function (x) { return x.toLowerCase() === n.toLowerCase(); }); },
    account: function (n) { return db.accounts[n]; },
    register: function (name, email, pw) {
      if (!/^[A-Za-z0-9_\-]{3,24}$/.test(name)) return { error: 'Use 3 to 24 letters, numbers, hyphens or underscores for your username.' };
      if (CC.nameTaken(name)) return { error: 'That username is already taken. Please choose another.' };
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: 'Enter a valid email address, like you@example.com.' };
      if (pw.length < 12) return { error: 'Your password needs at least 12 characters.' };
      db.accounts[name] = { email: email.toLowerCase(), pw: hash(pw) };
      CC.signIn(name); save(); return { ok: true, user: name };
    },
    login: function (id, pw) {
      var l = id.trim().toLowerCase();
      var key = Object.keys(db.accounts).filter(function (n) { return n.toLowerCase() === l || db.accounts[n].email === l; })[0];
      if (!key || db.accounts[key].pw !== hash(pw)) return { error: 'That username or email and password don\u2019t match. Please try again.' };
      CC.signIn(key); return { ok: true, user: key };
    },
    setEmail: function (n, email) { if (db.accounts[n]) { db.accounts[n].email = email.toLowerCase(); save(); } },
    settings: function (n) { return Object.assign({ bio: '', showProfile: true, showOnline: false, dms: false, replies: true, mentions: true, digest: false }, db.settings[n]); },
    setSettings: function (n, patch) { db.settings[n] = Object.assign({}, db.settings[n], patch); save(); },
    myThreads: function (n) { return db.threads.filter(function (t) { return t.author === n && !t.hidden; }); },
    exportData: function (n) {
      return { username: n, account: db.accounts[n] ? { email: db.accounts[n].email } : null, settings: CC.settings(n),
        posts: db.threads.filter(function (t) { return t.author === n; }).map(function (t) { return { title: t.title, body: t.body, forum: t.forum, tags: t.tags }; }),
        replies: db.threads.reduce(function (a, t) { return a.concat(t.replies.filter(function (r) { return r.author === n; }).map(function (r) { return { thread: t.title, body: r.body }; })); }, []) };
    },
    deleteAccount: function (n) {
      delete db.accounts[n]; delete db.settings[n];
      db.members = db.members.filter(function (m) { return m.name !== n; });
      db.threads.forEach(function (t) { if (t.author === n) { t.author = 'Former member'; t.anon = false; } t.replies.forEach(function (r) { if (r.author === n) r.author = 'Former member'; }); });
      save(); CC.signOut();
    },
    /* ---- content ---- */
    advocates: function () { return ADVOCATES; },
    advocate: function (id) { return ADVOCATES.filter(function (a) { return a.id === id; })[0]; },
    resources: function () { return RESOURCES; },
    guides: function () { return GUIDES; },
    addMessage: function (m) { m.id = uid('m'); m.ts = Date.now(); db.messages.push(m); save(); return m; },
    /* ---- moderation ---- */
    reports: function (status) { return db.reports.filter(function (r) { return !status || r.status === status; }); },
    log: function () { return db.log; },
    members: function () {
      return db.members.map(function (m) {
        var mine = db.reports.filter(function (r) { return r.author === m.name; });
        var open = mine.filter(function (r) { return r.status === 'open'; }).length;
        var w = (db.users[m.name] && db.users[m.name].warnings) || 0;
        return { name: m.name, role: m.role || CC.role(m.name), joined: m.joined, reports: mine.length, warnings: w, status: open ? 'Under review' : (w ? 'Warned' : 'Active') };
      });
    },
    resolveReport: function (id, action, by) {
      var r = db.reports.filter(function (x) { return x.id === id; })[0]; if (!r) return;
      var th = r.thread ? CC.thread(r.thread) : null, it = th;
      if (th && r.item && r.item !== th.id) it = th.replies.filter(function (x) { return x.id === r.item; })[0] || null;
      /* 'approve' deliberately changes nothing: the content stays and the report is closed. */
      if (action === 'hide' && it) { if (it === th) th.hidden = true; else { it.body = '[This reply is hidden while moderators review it.]'; it.helpBase = 0; it.helpers = []; } }
      if (action === 'delete' && it) { if (it === th) db.threads.splice(db.threads.indexOf(th), 1); else { it.body = '[This reply was removed by a moderator.]'; it.helpBase = 0; it.helpers = []; } }
      if (action === 'warn') { var u = db.users[r.author] = db.users[r.author] || {}; u.warnings = (u.warnings || 0) + 1; }
      r.status = 'resolved'; r.resolved = { action: action, by: by, ts: Date.now() };
      db.log.unshift({ ts: Date.now(), by: by, action: action, report: id, author: r.author });
      save();
    },
    ago: function (ts) {
      var s = Math.max(1, Math.round((Date.now() - ts) / 1000));
      if (s < 60) return 'just now';
      var m = Math.round(s / 60); if (m < 60) return m + ' min ago';
      var h = Math.round(m / 60); if (h < 24) return h + (h === 1 ? ' hr ago' : ' hrs ago');
      var d = Math.round(h / 24); return d + (d === 1 ? ' day ago' : ' days ago');
    },
    esc: function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  };
  window.CC = CC;
})();
