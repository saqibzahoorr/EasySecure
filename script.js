/**
 * EasySecure — script.js
 * Unique Password Generator
 * Developed by SAQIB KHAN
 */

'use strict';

/* =============================================
   CONSTANTS & WORDLIST
============================================= */

const CHARS = {
  upper:   'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower:   'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?',
  similar: /[0OlI1]/g
};

const WORDLIST = [
  'apple','anchor','arrow','amber','arctic','angel','atlas','aurora','azure','abyss',
  'beach','blaze','blade','brave','brisk','bridge','bright','brook','bronze','blast',
  'cabin','canoe','cedar','chase','cloud','coast','coral','crane','crisp','crown',
  'delta','depth','diver','dream','drift','dusk','dwarf','dagger','dance','dawn',
  'eagle','earth','echo','ember','epoch','equip','event','exact','exile','extra',
  'falcon','feast','field','flame','flash','fleet','flint','flood','floral','force',
  'glade','glare','gleam','globe','gloom','gloss','glyph','grace','grand','grove',
  'haven','hawk','heart','hedge','helix','heron','hippo','honor','horde','hyper',
  'image','indie','inlet','inner','intel','inter','ionic','ivory','ideal','index',
  'jewel','joker','jolly','judge','jumbo','jungle','juror','jelly','joint',
  'karma','kite','knack','kneel','knife','knoll','knave','krypton','kindle','kudos',
  'lance','laser','latch','lemon','level','light','limit','lodge','lunar','lynx',
  'magic','maple','march','marsh','media','merge','metal','mirth','model','moose',
  'nerve','nexus','night','ninja','noble','north','notch','novel','nymph','neon',
  'ocean','orbit','order','otter','outdo','overt','oxbow','oxide','ozone','onyx',
  'panel','patch','peace','pearl','pixel','plank','plasm','plaza','plume','polar',
  'quake','qualm','quart','quest','queue','quill','quota','quote','query','quick',
  'radar','raven','reach','realm','recon','relay','ridge','rivet','robot','rocky',
  'sabre','scout','serum','shade','shall','shark','shelf','shift','shine','sigma',
  'swift','storm','stone','steal','steam','stark','stare','spark','space','solar',
  'table','talon','tiger','titan','token','torch','trace','track','trail','train',
  'ultra','umbra','unity','upper','urban','usage','usher','umber','upton',
  'valor','vault','venom','verse','vista','vital','vivid','vocal','volts','viper',
  'water','watch','weave','whale','whirl','white','width','windy','witch','world'
];

/* =============================================
   DOM ELEMENTS
============================================= */

const $ = id => document.getElementById(id);

const els = {
  passwordText:    $('password-text'),
  passwordBox:     $('password-box'),
  copyBtn:         $('copy-btn'),
  refreshBtn:      $('refresh-btn'),
  generateBtn:     $('generate-btn'),

  lengthSlider:    $('length-slider'),
  lengthBadge:     $('length-badge'),

  toggleUpper:     $('toggle-upper'),
  toggleLower:     $('toggle-lower'),
  toggleNumbers:   $('toggle-numbers'),
  toggleSymbols:   $('toggle-symbols'),
  toggleSimilar:   $('toggle-similar'),

  excludeInput:    $('exclude-input'),

  strengthBar:     $('strength-bar'),
  strengthLabel:   $('strength-label'),
  entropyLabel:    $('entropy-label'),

  historyList:     $('history-list'),
  clearHistoryBtn: $('clear-history-btn'),

  phraseCount:     $('phrase-count'),
  phraseBadge:     $('phrase-badge'),
  phraseSep:       $('phrase-separator'),
  phraseOutput:    $('phrase-output'),
  phraseBtn:       $('phrase-btn'),
  phraseCopyBtn:   $('phrase-copy-btn'),

  pinLength:       $('pin-length'),
  pinBadge:        $('pin-badge'),
  pinOutput:       $('pin-output'),
  pinBtn:          $('pin-btn'),
  pinCopyBtn:      $('pin-copy-btn'),

  navbar:          $('navbar'),
  hamburger:       $('hamburger'),
  navLinks:        $('nav-links'),

  themeToggle:     $('theme-toggle'),
  themeIcon:       $('theme-icon'),

  toastContainer:  $('toast-container'),

  statGenerated:   $('stat-generated'),
  statEntropy:     $('stat-entropy')
};

/* =============================================
   APP STATE
============================================= */

const state = {
  currentPassword: '',
  currentPhrase:   '',
  currentPin:      '',
  history:         [],
  generated:       0,
  maxEntropy:      0,
  theme:           'dark'
};

/* =============================================
   SECURE RANDOM
============================================= */

function secureRandom(max) {
  if (!Number.isInteger(max) || max <= 0) {
    throw new Error('Invalid secureRandom max value');
  }
  const arr   = new Uint32Array(1);
  const limit = 0x100000000 - (0x100000000 % max);
  let rand;
  do {
    crypto.getRandomValues(arr);
    rand = arr[0];
  } while (rand >= limit);
  return rand % max;
}

/* =============================================
   PASSWORD GENERATOR
============================================= */

function buildCharset() {
  let charset = '';

  if (els.toggleUpper?.checked)   charset += CHARS.upper;
  if (els.toggleLower?.checked)   charset += CHARS.lower;
  if (els.toggleNumbers?.checked) charset += CHARS.numbers;
  if (els.toggleSymbols?.checked) charset += CHARS.symbols;

  if (els.toggleSimilar?.checked) {
    charset = charset.replace(CHARS.similar, '');
  }

  const exclude = els.excludeInput?.value || '';
  if (exclude) {
    const escaped = exclude.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
    const regex   = new RegExp(`[${escaped}]`, 'g');
    charset = charset.replace(regex, '');
  }

  return [...new Set(charset)].join('');
}

function generatePassword(length, charset) {
  if (!charset.length) return '';
  const result = [];
  for (let i = 0; i < length; i++) {
    result.push(charset[secureRandom(charset.length)]);
  }
  return result.join('');
}

function calcEntropy(charsetSize, length) {
  if (!charsetSize || !length) return 0;
  return Math.floor(length * Math.log2(charsetSize));
}

function getStrength(entropy) {
  if (entropy < 50) return { label: 'Weak',        cls: 'strength--weak',    pct: 25  };
  if (entropy < 70) return { label: 'Medium',       cls: 'strength--medium',  pct: 50  };
  if (entropy < 90) return { label: 'Strong',       cls: 'strength--strong',  pct: 75  };
  return              { label: 'Very Strong',  cls: 'strength--vstrong', pct: 100 };
}

function doGenerate() {
  const length  = parseInt(els.lengthSlider?.value || 16, 10);
  const charset = buildCharset();

  if (!charset.length) {
    showToast('Select at least one character type!', 'error');
    return;
  }

  const password = generatePassword(length, charset);
  const entropy  = calcEntropy(charset.length, length);
  const strength = getStrength(entropy);

  state.currentPassword = password;
  state.generated++;
  state.maxEntropy = Math.max(state.maxEntropy, entropy);

  if (els.passwordText) els.passwordText.textContent = password;

  updateStrengthMeter(strength, entropy);
  updateStats();
  addToHistory(password, entropy, strength.label);
  animateGenerate();
}

function updateStrengthMeter(strength, entropy) {
  if (!els.strengthBar) return;

  const meter = els.strengthBar.parentElement?.parentElement;
  if (meter) {
    meter.className = 'strength-meter';
    meter.classList.add(strength.cls);
  }

  els.strengthBar.style.width = strength.pct + '%';
  if (els.strengthLabel) els.strengthLabel.textContent = strength.label;
  if (els.entropyLabel)  els.entropyLabel.textContent  = `Entropy: ${entropy} bits`;
}

function animateGenerate() {
  if (!els.passwordBox) return;

  els.passwordBox.style.transition  = 'none';
  els.passwordBox.style.boxShadow   = '0 0 24px rgba(0,200,255,0.6)';

  requestAnimationFrame(() => {
    setTimeout(() => {
      els.passwordBox.style.transition = '';
      els.passwordBox.style.boxShadow  = '';
    }, 350);
  });

  if (els.generateBtn) {
    els.generateBtn.classList.add('btn--clicked');
    setTimeout(() => els.generateBtn.classList.remove('btn--clicked'), 300);
  }
}

/* =============================================
   COPY TO CLIPBOARD
============================================= */

async function copyText(text, label = 'Text') {
  if (!text) {
    showToast('Nothing to copy!', 'error');
    return false;
  }

  try {
    await navigator.clipboard.writeText(text);
    showToast(`${label} copied!`, 'success');
    return true;
  } catch {
    showToast('Copy failed — please copy manually.', 'error');
    return false;
  }
}

function doCopy() {
  copyText(state.currentPassword, 'Password');
}

/* =============================================
   HISTORY
============================================= */

function addToHistory(password, entropy, strengthLabel) {
  state.history.unshift({ password, entropy, strengthLabel, time: new Date() });
  if (state.history.length > 20) state.history.pop();
  renderHistory();
}

function renderHistory() {
  if (!els.historyList) return;

  els.historyList.innerHTML = '';

  if (!state.history.length) {
    els.historyList.innerHTML = '<li class="history-empty">No passwords generated yet.</li>';
    return;
  }

  state.history.forEach(item => {
    const li = document.createElement('li');
    li.className = 'history-item';
    li.innerHTML = `
      <span class="history-item__pw">${escHtml(item.password)}</span>
      <span class="history-item__meta">${item.strengthLabel} · ${item.entropy} bits</span>
    `;
    li.addEventListener('click', () => copyText(item.password, 'Password'));
    els.historyList.appendChild(li);
  });
}

function clearHistory() {
  state.history = [];
  renderHistory();
  showToast('History cleared!', 'success');
}

/* =============================================
   PASSPHRASE
============================================= */

function generatePassphrase() {
  const count     = parseInt(els.phraseCount?.value || 4, 10);
  const separator = els.phraseSep?.value || '-';
  const words     = [];

  for (let i = 0; i < count; i++) {
    words.push(WORDLIST[secureRandom(WORDLIST.length)]);
  }

  state.currentPhrase = words.join(separator);
  if (els.phraseOutput) els.phraseOutput.textContent = state.currentPhrase;
}

/* =============================================
   PIN GENERATOR
============================================= */

function generatePin() {
  const length = parseInt(els.pinLength?.value || 4, 10);
  let pin = '';
  for (let i = 0; i < length; i++) pin += secureRandom(10);
  state.currentPin = pin;
  if (els.pinOutput) els.pinOutput.textContent = pin;
}

/* =============================================
   STATS
============================================= */

function updateStats() {
  if (els.statGenerated) els.statGenerated.textContent = state.generated;
  if (els.statEntropy)   els.statEntropy.textContent   = state.maxEntropy;
}

/* =============================================
   TOASTS
============================================= */

function showToast(message, type = 'info') {
  if (!els.toastContainer) return;

  const toast = document.createElement('div');
  toast.className   = `toast toast--${type}`;
  toast.textContent = message;
  els.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast--out');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  }, 2500);
}

/* =============================================
   SLIDERS
============================================= */

function updateSliderFill(slider) {
  if (!slider) return;
  const min = parseFloat(slider.min);
  const max = parseFloat(slider.max);
  const val = parseFloat(slider.value);
  const pct = ((val - min) / (max - min)) * 100;
  slider.style.setProperty('--slider-pct', pct + '%');
}

function setupSlider(slider, badge) {
  if (!slider || !badge) return;
  updateSliderFill(slider);
  badge.textContent = slider.value;
  slider.addEventListener('input', () => {
    badge.textContent = slider.value;
    updateSliderFill(slider);
  });
}

/* =============================================
   THEME
============================================= */

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  state.theme = theme;
  if (els.themeIcon) els.themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
  try { localStorage.setItem('pgp-theme', theme); } catch { /* storage unavailable */ }
}

function toggleTheme() {
  applyTheme(state.theme === 'dark' ? 'light' : 'dark');
}

/* =============================================
   MOBILE MENU
============================================= */

function toggleMenu() {
  const isOpen = els.navLinks?.classList.toggle('open');
  els.hamburger?.classList.toggle('open');
  els.hamburger?.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  els.hamburger?.setAttribute('aria-label', isOpen ? 'Close mobile menu' : 'Open mobile menu');
}

function closeMenu() {
  els.navLinks?.classList.remove('open');
  els.hamburger?.classList.remove('open');
  els.hamburger?.setAttribute('aria-expanded', 'false');
  els.hamburger?.setAttribute('aria-label', 'Open mobile menu');
}

/* =============================================
   SCROLL REVEAL
============================================= */

function setupReveal() {
  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

/* =============================================
   NAVBAR SCROLL
============================================= */

function setupNavbarScroll() {
  window.addEventListener('scroll', () => {
    if (!els.navbar) return;
    els.navbar.style.background = window.scrollY > 80 ? 'rgba(5,10,18,0.97)' : '';
  }, { passive: true });
}

/* =============================================
   PARTICLES
============================================= */

function setupParticles() {
  const canvas = document.getElementById('particles-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let particles = [];
  let W, H;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function createParticle() {
    return {
      x:  Math.random() * W,
      y:  Math.random() * H,
      r:  Math.random() * 2,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4
    };
  }

  function initParticles() {
    resize();
    const count = W < 768 ? 40 : 90;
    particles = Array.from({ length: count }, createParticle);
  }

  function animate() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = W;
      if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H;
      if (p.y > H) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,200,255,0.5)';
      ctx.fill();
    });
    requestAnimationFrame(animate);
  }

  window.addEventListener('resize', resize);
  initParticles();
  animate();
}

/* =============================================
   KEYBOARD SHORTCUTS
============================================= */

function setupKeyboard() {
  document.addEventListener('keydown', e => {
    const tag    = document.activeElement?.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (typing) return;

    if (e.ctrlKey && e.key.toLowerCase() === 'g') {
      e.preventDefault();
      doGenerate();
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      doCopy();
    }
    if (e.key === 'Escape') closeMenu();
  });
}

/* =============================================
   UTILITIES
============================================= */

function escHtml(str) {
  return String(str)
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;');
}

/* =============================================
   EVENT LISTENERS
============================================= */

function attachEvents() {
  els.generateBtn?.addEventListener('click', doGenerate);
  els.copyBtn?.addEventListener('click', doCopy);
  els.refreshBtn?.addEventListener('click', doGenerate);

  setupSlider(els.lengthSlider, els.lengthBadge);
  setupSlider(els.phraseCount,  els.phraseBadge);
  setupSlider(els.pinLength,    els.pinBadge);

  [els.toggleUpper, els.toggleLower, els.toggleNumbers, els.toggleSymbols, els.toggleSimilar]
    .forEach(toggle => {
      toggle?.addEventListener('change', () => {
        if (state.currentPassword) doGenerate();
      });
    });

  let debounce;
  els.excludeInput?.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => {
      if (state.currentPassword) doGenerate();
    }, 250);
  });

  els.clearHistoryBtn?.addEventListener('click', clearHistory);

  els.phraseBtn?.addEventListener('click', generatePassphrase);
  els.phraseCopyBtn?.addEventListener('click', () => copyText(state.currentPhrase, 'Passphrase'));

  els.pinBtn?.addEventListener('click', generatePin);
  els.pinCopyBtn?.addEventListener('click', () => copyText(state.currentPin, 'PIN'));

  els.themeToggle?.addEventListener('click', toggleTheme);
  els.hamburger?.addEventListener('click', toggleMenu);

  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('click', e => {
    if (!els.navbar?.contains(e.target)) closeMenu();
  });
}

/* =============================================
   INIT
============================================= */

function init() {
  let savedTheme = 'dark';
  try { savedTheme = localStorage.getItem('pgp-theme') || 'dark'; } catch { /* storage unavailable */ }

  applyTheme(savedTheme);
  attachEvents();
  setupReveal();
  setupNavbarScroll();
  setupParticles();
  setupKeyboard();
  doGenerate();
}

document.addEventListener('DOMContentLoaded', init);