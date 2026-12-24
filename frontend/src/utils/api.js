const timeoutMs = 20000

async function request(path, options = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(path, { ...options, signal: controller.signal })
    const data = await response.json().catch(() => ({ detail: 'The server returned an unreadable response.' }))
    if (!response.ok) throw new Error(data.detail || `Request failed (${response.status})`)
    return data
  } finally {
    clearTimeout(timer)
  }
}

export async function healthCheck() {
  try {
    return await request('/api/health')
  } catch {
    return { status: 'offline', gemini_configured: false }
  }
}

export async function chat(message, history = [], options = {}) {
  try {
    return await request('/api/assistant/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        history,
        response_length: options.responseLength || 'standard',
        language: options.language || 'en-US',
      }),
    })
  } catch {
    return {
      response:
        'I’m available in offline mode. I can still guide you around the app, explain keyboard navigation, and suggest reading or mobility settings.',
      mode: 'offline',
    }
  }
}

export async function simplify(text, outputMode = 'plain', readingLevel = 'simple') {
  try {
    return await request('/api/simplify/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, output_mode: outputMode, reading_level: readingLevel }),
    })
  } catch {
    const simplified = text
      .replace(/\b(utilize|utilise)\b/gi, 'use')
      .replace(/\bapproximately\b/gi, 'about')
      .replace(/\badditional\b/gi, 'extra')
      .replace(/\brequire\b/gi, 'need')
      .replace(/\bcommence\b/gi, 'start')
      .replace(/\s+/g, ' ')
      .trim()
    const sentences = simplified.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()).filter(Boolean) || [simplified]
    const output =
      outputMode === 'steps'
        ? sentences.map((s, i) => `${i + 1}. ${s}`).join('\n')
        : outputMode === 'summary'
          ? sentences.slice(0, readingLevel === 'simple' ? 2 : 4).join(' ')
          : simplified
    return { original: text, simplified: output, sentences, mode: 'offline', output_mode: outputMode, reading_level: readingLevel }
  }
}

export async function describeImage(file, mode = 'concise') {
  try {
    const form = new FormData()
    form.append('file', file)
    form.append('mode', mode)
    return await request('/api/vision/describe', { method: 'POST', body: form })
  } catch {
    return {
      description:
        'Offline mode: the image could not be analyzed. The app does not guess image contents or text. Try again when the backend and Gemini service are available.',
      mode: 'offline',
      detail_level: mode,
    }
  }
}

export async function breakDownTask(goal, language = 'en-US') {
  try {
    return await request('/api/assistant/task', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goal, language }),
    })
  } catch {
    return {
      goal,
      steps: [
        `Gather what you need for: ${goal}.`,
        'Focus on just the very first small action.',
        'Take a short pause when that part is done.',
        'Continue one small step at a time until complete.',
      ],
      mode: 'offline',
    }
  }
}

export async function getTaskHelp(goal, currentStep, stepIndex = 0) {
  try {
    return await request('/api/assistant/task/stuck', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goal, current_step: currentStep, step_index: stepIndex }),
    })
  } catch {
    return {
      advice: `Let's make step ${stepIndex + 1} smaller: spend 30 seconds preparing for "${currentStep}", or skip to the next step and come back later.`,
      mode: 'offline',
    }
  }
}
