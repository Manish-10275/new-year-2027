(() => {
  const scenes = Array.from(document.querySelectorAll('.scene'));
  const total = scenes.length;
  let current = 0;
  let userName = '';
  let autoTimer = null;
  let typeTimer = null;
  let soundOn = false;
  let audioCtx = null;
  let musicLoop = null;
  let rejected = false;
  const litStars = new Set();

  const introGate = document.getElementById('introGate');
  const nameForm = document.getElementById('nameForm');
  const nameInput = document.getElementById('nameInput');
  const nameError = document.getElementById('nameError');
  const startSilent = document.getElementById('startSilent');
  const hudName = document.getElementById('hudName');
  const chatAvatar = document.getElementById('chatAvatar');
  const soundToggle = document.getElementById('soundToggle');
  const reelBar = document.getElementById('reelBar');
  const progressDots = document.getElementById('progressDots');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const navHint = document.getElementById('navHint');
  const stageEl = document.getElementById('stage');
  const chatCard = document.querySelector('.chat-card');
  const typedDraft = document.getElementById('typedDraft');
  const sendDraftBtn = document.getElementById('sendDraftBtn');
  const chatCaption = document.getElementById('chatCaption');
  const starField = document.getElementById('starField');
  const starCount = document.getElementById('starCount');
  const wishBox = document.getElementById('wishBox');
  const toRevealBtn = document.getElementById('toRevealBtn');
  const yearFlip = document.querySelector('.year-flip');
  const wishForm = document.getElementById('wishForm');
  const wishInput = document.getElementById('wishInput');
  const wishStatus = document.getElementById('wishStatus');
  const launchedLayer = document.getElementById('launchedLayer');
  const copyHandleBtn = document.getElementById('copyHandleBtn');
  const copyStatus = document.getElementById('copyStatus');
  const fireworkBtn = document.getElementById('fireworkBtn');
  const copyLinkBtn = document.getElementById('copyLinkBtn');
  const changeNameBtn = document.getElementById('changeNameBtn');

  const wishes = [
    'Peaceful mornings where nothing feels rushed.',
    'Laughter with people who genuinely feel like home.',
    'Bold chances that surprise you in the best way.',
    'Good health, quiet confidence & lighter days.',
    'Moments in 2027 you will want to replay forever.'
  ];

  // Pre-fill name from ?name=... URL param if shared
  const params = new URLSearchParams(window.location.search);
  const prefilled = (params.get('name') || '').trim().slice(0, 28);
  if (prefilled) nameInput.value = prefilled;

  function applyName(raw) {
    const clean = raw.trim().replace(/\s+/g, ' ').slice(0, 28);
    userName = clean;
    document.title = `Happy New Year 2027, ${clean}`;
    hudName.textContent = `For ${clean} · 2027`;
    chatAvatar.textContent = clean.charAt(0).toUpperCase() || 'Y';
    document.querySelectorAll('[data-fill-name]').forEach((el) => {
      el.textContent = clean;
    });
    const url = new URL(window.location.href);
    url.searchParams.set('name', clean);
    window.history.replaceState({}, '', url.toString());
  }

  // ---------- Starfield + Aurora Fireworks Canvas ----------
  const canvas = document.getElementById('auroraCanvas');
  const ctx = canvas.getContext('2d');
  let W = 0;
  let H = 0;
  const stars = [];
  const sparks = [];
  const palette = ['#f3d59b', '#f5a9bc', '#c8a6ff', '#ffffff', '#ffe5b4'];

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    stars.length = 0;
    const count = Math.min(125, Math.floor((W * H) / 9800));
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 1.6 + 0.35,
        a: Math.random() * 0.65 + 0.25,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.018 + 0.008
      });
    }
  }

  function burst(x, y, count = 44) {
    const c = palette[Math.floor(Math.random() * palette.length)];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
      const spd = Math.random() * 4.2 + 1.3;
      sparks.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        decay: Math.random() * 0.014 + 0.009,
        size: Math.random() * 2.2 + 0.9,
        color: i % 3 === 0 ? '#ffffff' : c
      });
    }
    if (soundOn) playChime(659.25 + Math.random() * 220, 0.032, 0.4);
  }

  function fireworkShow(times = 3) {
    for (let i = 0; i < times; i++) {
      setTimeout(() => burst(W * (0.2 + Math.random() * 0.6), H * (0.18 + Math.random() * 0.36), 52), i * 360);
    }
  }

  function loop() {
    ctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      s.phase += s.speed;
      const alpha = s.a * (0.65 + 0.35 * Math.sin(s.phase));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(246, 242, 234, ${alpha.toFixed(3)})`;
      ctx.fill();
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.04;
      p.vx *= 0.985;
      p.life -= p.decay;
      if (p.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(loop);
  }
  window.addEventListener('resize', resize);
  resize();
  loop();

  // ---------- Synthesized Ambient Chimes ----------
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playChime(freq, gainLevel = 0.05, dur = 1.6) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainLevel, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  const notes = [392, 493.88, 587.33, 659.25, 783.99, 659.25, 587.33, 493.88, 440, 523.25, 659.25, 783.99, 587.33, 493.88];
  let nIdx = 0;

  function startMusic() {
    soundOn = true;
    soundToggle.classList.add('playing');
    soundToggle.setAttribute('aria-pressed', 'true');
    ensureAudio();
    if (musicLoop) clearInterval(musicLoop);
    playChime(notes[nIdx % notes.length], 0.04, 1.9);
    nIdx++;
    musicLoop = setInterval(() => {
      if (!soundOn) return;
      playChime(notes[nIdx % notes.length], 0.036, 1.9);
      nIdx++;
    }, 840);
  }

  function stopMusic() {
    soundOn = false;
    soundToggle.classList.remove('playing');
    soundToggle.setAttribute('aria-pressed', 'false');
    if (musicLoop) {
      clearInterval(musicLoop);
      musicLoop = null;
    }
  }
  soundToggle.addEventListener('click', () => (soundOn ? stopMusic() : startMusic()));

  // ---------- Progress Dots & Reel Bar ----------
  scenes.forEach((_, i) => {
    const d = document.createElement('button');
    d.type = 'button';
    d.className = 'progress-dot';
    d.setAttribute('aria-label', `Scene ${i + 1}`);
    d.addEventListener('click', () => goTo(i));
    progressDots.appendChild(d);

    const seg = document.createElement('div');
    seg.className = 'reel-seg';
    seg.innerHTML = '<span class="reel-fill"></span>';
    reelBar.appendChild(seg);
  });

  function updateHud() {
    progressDots.querySelectorAll('.progress-dot').forEach((d, i) => {
      d.classList.toggle('active', i === current);
      d.classList.toggle('done', i < current);
    });
    reelBar.querySelectorAll('.reel-seg').forEach((seg, i) => seg.classList.toggle('filled', i <= current));
    prevBtn.disabled = current === 0;
    nextBtn.style.visibility = current === total - 1 ? 'hidden' : 'visible';
    navHint.textContent = current === 4 ? 'Light all 5 stars' : 'Tap Next anytime';
  }

  window.addEventListener('pointermove', (e) => {
    const dx = (e.clientX / window.innerWidth - 0.5) * -9;
    const dy = (e.clientY / window.innerHeight - 0.5) * -7;
    stageEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  });

  // ---------- Interactive Stars ----------
  function buildStars() {
    starField.innerHTML = '';
    wishes.forEach((w, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wish-star';
      btn.innerHTML = '&#10022;';
      btn.setAttribute('aria-label', `Open wish star ${idx + 1}`);
      btn.addEventListener('click', () => {
        if (!litStars.has(idx)) {
          litStars.add(idx);
          btn.classList.add('lit');
          starCount.textContent = String(litStars.size);
          const r = btn.getBoundingClientRect();
          burst(r.left + r.width / 2, r.top + r.height / 2, 26);
        }
        wishBox.textContent = w;
        if (soundOn) playChime(523.25 + idx * 75, 0.065, 1.5);
        if (litStars.size === wishes.length) {
          toRevealBtn.classList.add('show');
          fireworkShow(2);
        }
      });
      starField.appendChild(btn);
    });
  }
  buildStars();
  toRevealBtn.addEventListener('click', () => goTo(5));

  // ---------- Chat Rejection ----------
  function runTyping() {
    clearInterval(typeTimer);
    rejected = false;
    chatCard.classList.remove('rejected');
    chatCaption.textContent = 'Watch what happens—or hit Send.';
    const msg = `Happy New Year 2027 ${userName || 'friend'}!!`;
    let i = 0;
    typedDraft.textContent = '';
    typeTimer = setInterval(() => {
      typedDraft.textContent = msg.slice(0, i++);
      if (i > msg.length) {
        clearInterval(typeTimer);
        setTimeout(() => {
          if (current === 2 && !rejected) rejectDraft();
        }, 700);
      }
    }, 52);
  }

  function rejectDraft() {
    if (rejected) return;
    rejected = true;
    clearInterval(typeTimer);
    chatCard.classList.add('rejected');
    chatCaption.textContent = 'Nope. You deserve something way more memorable.';
    if (soundOn) playChime(329.63, 0.05, 0.5);
    scheduleAuto(2300);
  }
  sendDraftBtn.addEventListener('click', rejectDraft);

  // ---------- Navigation ----------
  function clearAuto() {
    if (autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
  }
  function scheduleAuto(ms) {
    clearAuto();
    autoTimer = setTimeout(() => {
      if (current < total - 1) goTo(current + 1);
    }, ms);
  }

  function goTo(idx) {
    clearAuto();
    clearInterval(typeTimer);
    current = Math.max(0, Math.min(total - 1, idx));
    scenes.forEach((sc, i) => sc.classList.toggle('active', i === current));
    updateHud();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (current === 0) scheduleAuto(4300);
    else if (current === 1) scheduleAuto(4200);
    else if (current === 2) runTyping();
    else if (current === 3) {
      fireworkShow(1);
      scheduleAuto(4400);
    } else if (current === 5) {
      yearFlip.classList.remove('flipped');
      setTimeout(() => {
        yearFlip.classList.add('flipped');
        fireworkShow(4);
      }, 480);
    } else if (current === 6) {
      fireworkShow(3);
    }
  }

  prevBtn.addEventListener('click', () => goTo(current - 1));
  nextBtn.addEventListener('click', () => goTo(current + 1));

  // ---------- Secret Wish Launcher ----------
  wishForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = wishInput.value.trim();
    if (!val) {
      wishStatus.textContent = 'Write a tiny wish first, even just two words.';
      return;
    }
    const f = document.createElement('div');
    f.className = 'launched-wish';
    f.style.left = `${28 + Math.random() * 44}%`;
    f.textContent = `✦ ${val}`;
    launchedLayer.appendChild(f);
    wishInput.value = '';
    wishStatus.textContent = 'Sent up into the 2027 stars. Rooting for you!';
    fireworkShow(2);
    if (soundOn) playChime(783.99, 0.06, 1.8);
    setTimeout(() => f.remove(), 6700);
  });

  // ---------- Finale Actions ----------
  fireworkBtn.addEventListener('click', () => fireworkShow(5));

  copyHandleBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('@i_m_manish_chouhan');
      copyStatus.textContent = 'Copied @i_m_manish_chouhan — ready for your story!';
    } catch {
      copyStatus.textContent = 'Mention @i_m_manish_chouhan in your story!';
    }
    if (soundOn) playChime(659.25, 0.05, 0.9);
  });

  copyLinkBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      copyStatus.textContent = `Personal link copied for ${userName}!`;
    } catch {
      copyStatus.textContent = 'Copy the link right from your address bar!';
    }
  });

  changeNameBtn.addEventListener('click', () => {
    clearAuto();
    litStars.clear();
    starCount.textContent = '0';
    wishBox.textContent = 'Tap any star above to open its note.';
    toRevealBtn.classList.remove('show');
    buildStars();
    introGate.classList.remove('hidden');
    nameInput.focus();
  });

  // ---------- Start with Name Validation ----------
  function launchWithName(withSound) {
    const val = nameInput.value.trim();
    if (!val) {
      nameError.textContent = 'Pop your name in first so I can personalize this!';
      nameInput.focus();
      return;
    }
    nameError.textContent = '';
    applyName(val);
    introGate.classList.add('hidden');
    if (withSound) startMusic();
    else stopMusic();
    goTo(0);
  }

  nameForm.addEventListener('submit', (e) => {
    e.preventDefault();
    launchWithName(true);
  });
  startSilent.addEventListener('click', () => launchWithName(false));

  updateHud();
})();
