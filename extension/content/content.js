(() => {
  const isCompanionApp =
    (location.hostname === 'localhost' || location.hostname === '127.0.0.1') &&
    location.port === '5173';

  let currentSettings = null;
  let dwellTimer = null;
  let dwellTarget = null;
  let dwellRing = null;

  function ensureGoogleFont(fontFamily) {
    if (!fontFamily || fontFamily === 'site' || fontFamily === 'inter') return;
    const id = 'iac-google-fonts';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Inter:wght@400;500;600;700&family=Lexend:wght@400;500;600;700&display=swap';
    document.head?.appendChild(link);
  }

  function applySettings(s) {
    currentSettings = s;
    const root = document.documentElement;
    const allClasses = [
      'iac-active',
      'iac-theme-light',
      'iac-theme-dark',
      'iac-theme-warm',
      'iac-high-contrast',
      'iac-font-inter',
      'iac-font-lexend',
      'iac-font-atkinson',
      'iac-typography',
      'iac-reduce-motion',
      'iac-large-targets',
    ];
    root.classList.remove(...allClasses);

    if (!s || !s.enabled || isCompanionApp) {
      root.style.removeProperty('--iac-font-scale');
      root.style.removeProperty('--iac-line-height');
      root.style.removeProperty('--iac-letter-spacing');
      root.style.removeProperty('--iac-touch-size');
      return;
    }

    root.classList.add('iac-active');

    if (s.theme && s.theme !== 'site') {
      root.classList.add(`iac-theme-${s.theme}`);
    }
    if (s.contrastMode === 'high') {
      root.classList.add('iac-high-contrast');
    }
    if (s.fontFamily && s.fontFamily !== 'site') {
      ensureGoogleFont(s.fontFamily);
      root.classList.add(`iac-font-${s.fontFamily}`);
    }

    const scale = Number(s.fontScale) || 1;
    const lineHeight = Number(s.lineHeight) || 1.5;
    const letterSpacing = Number(s.letterSpacing) || 0;
    if (scale !== 1 || lineHeight !== 1.5 || letterSpacing !== 0) {
      root.classList.add('iac-typography');
      root.style.setProperty('--iac-font-scale', String(scale));
      root.style.setProperty('--iac-line-height', String(lineHeight));
      root.style.setProperty('--iac-letter-spacing', `${letterSpacing}em`);
    }

    if (s.reducedMotion) {
      root.classList.add('iac-reduce-motion');
    }

    const touchSize = Number(s.touchTargetSize) || 48;
    if (touchSize > 48) {
      root.classList.add('iac-large-targets');
      root.style.setProperty('--iac-touch-size', `${touchSize}px`);
    }
  }

  function speakText(text) {
    if (!text || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = Number(currentSettings?.audioSpeed) || 1.0;
    window.speechSynthesis.speak(utter);
  }

  function stopSpeech() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  function removeOverlay() {
    document.getElementById('iac-overlay')?.remove();
  }

  function showOverlay({ title, body, speakText: textToSpeak, loading }) {
    removeOverlay();
    const box = document.createElement('section');
    box.id = 'iac-overlay';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-live', 'polite');
    box.setAttribute('aria-label', title || 'Inclusive Accessibility Companion');

    const header = document.createElement('div');
    header.id = 'iac-overlay-header';

    const h = document.createElement('h2');
    h.id = 'iac-overlay-title';
    h.textContent = title || 'Inclusive Accessibility Companion';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'iac-overlay-btn';
    closeBtn.textContent = 'Close';
    closeBtn.addEventListener('click', () => {
      stopSpeech();
      removeOverlay();
    });

    header.appendChild(h);
    header.appendChild(closeBtn);

    const p = document.createElement('p');
    p.id = 'iac-overlay-body';
    p.textContent = body || '';

    const actions = document.createElement('div');
    actions.id = 'iac-overlay-actions';

    if (!loading && textToSpeak) {
      const readBtn = document.createElement('button');
      readBtn.type = 'button';
      readBtn.className = 'iac-overlay-btn iac-overlay-btn-primary';
      readBtn.textContent = 'Read Aloud';
      readBtn.addEventListener('click', () => speakText(textToSpeak));

      const stopBtn = document.createElement('button');
      stopBtn.type = 'button';
      stopBtn.className = 'iac-overlay-btn';
      stopBtn.textContent = 'Stop Audio';
      stopBtn.addEventListener('click', stopSpeech);

      actions.appendChild(readBtn);
      actions.appendChild(stopBtn);
    }

    box.appendChild(header);
    box.appendChild(p);
    if (actions.childNodes.length) box.appendChild(actions);

    document.body.appendChild(box);
    closeBtn.focus();
  }

  // Dwell Tap Assist across webpages
  function clearDwell() {
    if (dwellTimer) {
      clearTimeout(dwellTimer);
      dwellTimer = null;
    }
    dwellTarget = null;
    if (dwellRing) {
      dwellRing.remove();
      dwellRing = null;
    }
  }

  document.addEventListener('pointerover', (e) => {
    if (!currentSettings?.enabled || !currentSettings?.dwellTapEnabled || isCompanionApp) {
      return;
    }
    const target = e.target?.closest?.('button, a, [role="button"], input[type="submit"], input[type="button"]');
    if (!target || target.closest('#iac-overlay')) return;
    if (target === dwellTarget) return;

    clearDwell();
    dwellTarget = target;

    const ring = document.createElement('div');
    ring.className = 'iac-dwell-ring';
    ring.style.left = `${e.clientX}px`;
    ring.style.top = `${e.clientY}px`;
    document.body.appendChild(ring);
    dwellRing = ring;

    const delay = Number(currentSettings.dwellTapDuration) || 800;
    dwellTimer = setTimeout(() => {
      const clicked = dwellTarget;
      clearDwell();
      clicked?.click();
    }, delay);
  });

  document.addEventListener('pointerout', (e) => {
    if (dwellTarget && !dwellTarget.contains(e.relatedTarget)) {
      clearDwell();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.getElementById('iac-overlay')) {
      stopSpeech();
      removeOverlay();
    }
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'IAC_SPEAK') {
      speakText(msg.text);
      sendResponse({ ok: true });
    } else if (msg?.type === 'IAC_STOP_SPEAK') {
      stopSpeech();
      sendResponse({ ok: true });
    } else if (msg?.type === 'IAC_OVERLAY') {
      showOverlay(msg);
      sendResponse({ ok: true });
    } else if (msg?.type === 'IAC_GET_SELECTION') {
      sendResponse({ text: window.getSelection()?.toString()?.trim() || '' });
    }
  });

  chrome.storage.local.get('iac_settings').then((res) => {
    if (res.iac_settings) applySettings(res.iac_settings);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.iac_settings) {
      applySettings(changes.iac_settings.newValue);
    }
  });
})();
