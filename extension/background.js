const API_BASE = 'http://127.0.0.1:8000';

const DEFAULT_SETTINGS = {
  enabled: true,
  theme: 'site', // 'site' | 'light' | 'dark' | 'warm'
  fontFamily: 'site', // 'site' | 'inter' | 'lexend' | 'atkinson'
  fontScale: 1.0,
  letterSpacing: 0,
  lineHeight: 1.5,
  contrastMode: 'normal', // 'normal' | 'high'
  reducedMotion: false,
  touchTargetSize: 48,
  audioSpeed: 1.0,
  dwellTapEnabled: false,
  dwellTapDuration: 800,
  readingAssistEnabled: false,
  captionsEnabled: true,
  voiceAssistEnabled: false,
};

chrome.runtime.onInstalled.addListener(async () => {
  const stored = await chrome.storage.local.get('iac_settings');
  if (!stored.iac_settings) {
    await chrome.storage.local.set({ iac_settings: DEFAULT_SETTINGS });
  }

  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'iac-simplify',
      title: 'Simplify selected text (Inclusive Companion)',
      contexts: ['selection'],
    });
    chrome.contextMenus.create({
      id: 'iac-speak',
      title: 'Read selected text aloud (Inclusive Companion)',
      contexts: ['selection'],
    });
    chrome.contextMenus.create({
      id: 'iac-describe',
      title: 'Describe image (Inclusive Companion)',
      contexts: ['image'],
    });
  });
});

function localSimplify(text) {
  return text
    .replace(/\b(utilize|utilise)\b/gi, 'use')
    .replace(/\bapproximately\b/gi, 'about')
    .replace(/\badditional\b/gi, 'extra')
    .replace(/\brequire\b/gi, 'need')
    .replace(/\bcommence\b/gi, 'start')
    .replace(/\bsubsequent to\b/gi, 'after')
    .replace(/\bprior to\b/gi, 'before')
    .replace(/\s+/g, ' ')
    .trim();
}

async function simplifyText(text) {
  try {
    const res = await fetch(`${API_BASE}/api/simplify/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text.slice(0, 12000) }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    const simplified = localSimplify(text);
    return { original: text, simplified, mode: 'offline' };
  }
}

async function describeImageUrl(srcUrl) {
  try {
    const imgRes = await fetch(srcUrl);
    if (!imgRes.ok) throw new Error('Could not download image');
    const blob = await imgRes.blob();
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const mime = allowed.includes(blob.type) ? blob.type : 'image/jpeg';
    const file = new File([blob], 'page-image.jpg', { type: mime });

    const form = new FormData();
    form.append('file', file);

    const apiRes = await fetch(`${API_BASE}/api/vision/describe`, {
      method: 'POST',
      body: form,
    });
    if (!apiRes.ok) {
      const err = await apiRes.json().catch(() => ({}));
      throw new Error(err.detail || `HTTP ${apiRes.status}`);
    }
    return await apiRes.json();
  } catch (err) {
    return {
      description:
        'Could not analyze this image right now. Make sure the Inclusive Companion backend is running on http://127.0.0.1:8000 and the image allows access.',
      mode: 'offline',
      error: String(err?.message || err),
    };
  }
}

async function sendToTab(tabId, payload) {
  try {
    await chrome.tabs.sendMessage(tabId, payload);
  } catch {
    // Content script may not be loaded on restricted pages (e.g. chrome://)
  }
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab?.id) return;

  if (info.menuItemId === 'iac-speak' && info.selectionText) {
    await sendToTab(tab.id, {
      type: 'IAC_SPEAK',
      text: info.selectionText,
    });
    return;
  }

  if (info.menuItemId === 'iac-simplify' && info.selectionText) {
    await sendToTab(tab.id, {
      type: 'IAC_OVERLAY',
      title: 'Simplifying selected text...',
      body: 'Working on a clearer version of your selection.',
      loading: true,
    });
    const data = await simplifyText(info.selectionText);
    await sendToTab(tab.id, {
      type: 'IAC_OVERLAY',
      title: `Simplified Text (${data.mode === 'gemini' ? 'Gemini AI' : 'Offline Fallback'})`,
      body: data.simplified,
      speakText: data.simplified,
      loading: false,
    });
    return;
  }

  if (info.menuItemId === 'iac-describe' && info.srcUrl) {
    await sendToTab(tab.id, {
      type: 'IAC_OVERLAY',
      title: 'Describing image...',
      body: 'Sending image to Inclusive Companion Vision service.',
      loading: true,
    });
    const data = await describeImageUrl(info.srcUrl);
    await sendToTab(tab.id, {
      type: 'IAC_OVERLAY',
      title: `Image Description (${data.mode === 'gemini' ? 'Gemini Vision' : 'Unavailable'})`,
      body: data.description,
      speakText: data.description,
      loading: false,
    });
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'IAC_HEALTH') {
    fetch(`${API_BASE}/api/health`)
      .then((r) => r.json())
      .then((data) => sendResponse({ ok: true, data }))
      .catch(() => sendResponse({ ok: false, data: { status: 'offline' } }));
    return true;
  }
  if (message?.type === 'IAC_SIMPLIFY' && message.text) {
    simplifyText(message.text).then((data) => sendResponse({ ok: true, data }));
    return true;
  }
  return false;
});
