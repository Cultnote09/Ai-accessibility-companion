const DEFAULT_SETTINGS = {
  enabled: true,
  theme: 'site',
  fontFamily: 'site',
  fontScale: 1.0,
  letterSpacing: 0,
  lineHeight: 1.5,
  contrastMode: 'normal',
  reducedMotion: false,
  touchTargetSize: 48,
  audioSpeed: 1.0,
  dwellTapEnabled: false,
  dwellTapDuration: 800,
  readingAssistEnabled: false,
  captionsEnabled: true,
  voiceAssistEnabled: false,
};

const els = {
  enabled: document.getElementById('enabled'),
  theme: document.getElementById('theme'),
  fontFamily: document.getElementById('fontFamily'),
  fontScale: document.getElementById('fontScale'),
  fontScaleVal: document.getElementById('fontScaleVal'),
  lineHeight: document.getElementById('lineHeight'),
  lineHeightVal: document.getElementById('lineHeightVal'),
  audioSpeed: document.getElementById('audioSpeed'),
  audioSpeedVal: document.getElementById('audioSpeedVal'),
  contrastMode: document.getElementById('contrastMode'),
  reducedMotion: document.getElementById('reducedMotion'),
  largeTargets: document.getElementById('largeTargets'),
  dwellTapEnabled: document.getElementById('dwellTapEnabled'),
  apiStatus: document.getElementById('api-status'),
  actionMsg: document.getElementById('action-msg'),
  simplifyBtn: document.getElementById('simplifyBtn'),
  speakBtn: document.getElementById('speakBtn'),
  openAppBtn: document.getElementById('openAppBtn'),
  resetBtn: document.getElementById('resetBtn'),
};

let settings = { ...DEFAULT_SETTINGS };

function render() {
  els.enabled.checked = Boolean(settings.enabled);
  els.theme.value = settings.theme;
  els.fontFamily.value = settings.fontFamily;
  els.fontScale.value = settings.fontScale;
  els.fontScaleVal.textContent = `${Math.round(settings.fontScale * 100)}%`;
  els.lineHeight.value = settings.lineHeight;
  els.lineHeightVal.textContent = Number(settings.lineHeight).toFixed(1);
  els.audioSpeed.value = settings.audioSpeed;
  els.audioSpeedVal.textContent = `${Number(settings.audioSpeed).toFixed(1)}x`;
  els.contrastMode.checked = settings.contrastMode === 'high';
  els.reducedMotion.checked = Boolean(settings.reducedMotion);
  els.largeTargets.checked = Number(settings.touchTargetSize) > 48;
  els.dwellTapEnabled.checked = Boolean(settings.dwellTapEnabled);
}

async function save(partial) {
  settings = { ...settings, ...partial };
  render();
  await chrome.storage.local.set({ iac_settings: settings });
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function getSelectionFromTab(tabId) {
  try {
    const res = await chrome.tabs.sendMessage(tabId, { type: 'IAC_GET_SELECTION' });
    return res?.text || '';
  } catch {
    return '';
  }
}

async function init() {
  const stored = await chrome.storage.local.get('iac_settings');
  if (stored.iac_settings) {
    settings = { ...DEFAULT_SETTINGS, ...stored.iac_settings };
  }
  render();

  chrome.runtime.sendMessage({ type: 'IAC_HEALTH' }, (res) => {
    if (res?.ok && res?.data?.status === 'ok') {
      els.apiStatus.textContent = res.data.gemini_configured
        ? `Backend ready (${res.data.model})`
        : 'Backend ready (offline fallback)';
    } else {
      els.apiStatus.textContent = 'Local fallback mode';
    }
  });
}

els.enabled.addEventListener('change', () => save({ enabled: els.enabled.checked }));
els.theme.addEventListener('change', () => save({ theme: els.theme.value }));
els.fontFamily.addEventListener('change', () => save({ fontFamily: els.fontFamily.value }));
els.fontScale.addEventListener('input', () => save({ fontScale: Number(els.fontScale.value) }));
els.lineHeight.addEventListener('input', () => save({ lineHeight: Number(els.lineHeight.value) }));
els.audioSpeed.addEventListener('input', () => save({ audioSpeed: Number(els.audioSpeed.value) }));
els.contrastMode.addEventListener('change', () =>
  save({ contrastMode: els.contrastMode.checked ? 'high' : 'normal' })
);
els.reducedMotion.addEventListener('change', () => save({ reducedMotion: els.reducedMotion.checked }));
els.largeTargets.addEventListener('change', () =>
  save({ touchTargetSize: els.largeTargets.checked ? 60 : 48 })
);
els.dwellTapEnabled.addEventListener('change', () =>
  save({ dwellTapEnabled: els.dwellTapEnabled.checked })
);

els.simplifyBtn.addEventListener('click', async () => {
  const tab = await getActiveTab();
  if (!tab?.id) return;
  const text = await getSelectionFromTab(tab.id);
  if (!text) {
    els.actionMsg.textContent = 'Highlight text on the page first, or right-click any selection.';
    return;
  }
  els.actionMsg.textContent = 'Simplifying selection...';
  chrome.runtime.sendMessage({ type: 'IAC_SIMPLIFY', text }, async (res) => {
    const data = res?.data;
    if (!data?.simplified) {
      els.actionMsg.textContent = 'Could not simplify selection.';
      return;
    }
    await chrome.tabs.sendMessage(tab.id, {
      type: 'IAC_OVERLAY',
      title: `Simplified Text (${data.mode === 'gemini' ? 'Gemini AI' : 'Offline Fallback'})`,
      body: data.simplified,
      speakText: data.simplified,
      loading: false,
    });
    els.actionMsg.textContent = 'Displayed on page.';
  });
});

els.speakBtn.addEventListener('click', async () => {
  const tab = await getActiveTab();
  if (!tab?.id) return;
  const text = await getSelectionFromTab(tab.id);
  if (!text) {
    els.actionMsg.textContent = 'Highlight text on the page first.';
    return;
  }
  await chrome.tabs.sendMessage(tab.id, { type: 'IAC_SPEAK', text });
  els.actionMsg.textContent = 'Reading selection aloud.';
});

els.openAppBtn.addEventListener('click', () => {
  chrome.tabs.create({ url: 'http://localhost:5173/' });
});

els.resetBtn.addEventListener('click', async () => {
  settings = { ...DEFAULT_SETTINGS };
  render();
  await chrome.storage.local.set({ iac_settings: settings });
  els.actionMsg.textContent = 'Preferences reset.';
});

init();
