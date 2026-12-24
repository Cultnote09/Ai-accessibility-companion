export function getVoices() {
  if (!('speechSynthesis' in window)) return []
  return window.speechSynthesis.getVoices() || []
}

export function speak(text, optionsOrRate = 1, onEnd = () => {}) {
  if (!text || !('speechSynthesis' in window)) return false
  window.speechSynthesis.cancel()
  const opts = typeof optionsOrRate === 'object' && optionsOrRate !== null
    ? optionsOrRate
    : { rate: optionsOrRate }
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.rate = Number(opts.rate) || 1
  utterance.pitch = Number(opts.pitch) || 1
  if (opts.lang) utterance.lang = opts.lang
  if (opts.voiceURI) {
    const match = getVoices().find((v) => v.voiceURI === opts.voiceURI)
    if (match) utterance.voice = match
  }
  utterance.onend = onEnd
  window.speechSynthesis.speak(utterance)
  return true
}

export function speakProfile(text, profile, onEnd = () => {}) {
  return speak(text, {
    rate: profile?.audioSpeed ?? 1,
    pitch: profile?.audioPitch ?? 1,
    voiceURI: profile?.voiceURI ?? '',
    lang: profile?.language ?? 'en-US',
  }, onEnd)
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}

export function createRecognition(onText, onEnd = () => {}, lang = '') {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!Recognition) return null
  const recognition = new Recognition()
  recognition.continuous = true
  recognition.interimResults = true
  recognition.lang = lang || navigator.language || 'en-US'
  recognition.onresult = (event) => {
    let text = ''
    for (let i = event.resultIndex; i < event.results.length; i++) {
      text += event.results[i][0].transcript
    }
    onText(text, event.results[event.results.length - 1].isFinal)
  }
  recognition.onend = onEnd
  return recognition
}

export function playTone(duration = 900) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return false
    const ctx = new Ctx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 660
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration / 1000)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + duration / 1000)
    osc.onended = () => ctx.close()
    return true
  } catch {
    return false
  }
}

export function vibrate(pattern = 100) {
  if (navigator.vibrate) navigator.vibrate(pattern)
}

export function announce(message) {
  const node = document.getElementById('live-announcer')
  if (!node) return
  node.textContent = ''
  window.setTimeout(() => {
    node.textContent = message
  }, 30)
}
