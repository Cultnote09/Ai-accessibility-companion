import React, { useEffect, useRef, useState } from 'react'
import { Bot, Mic, MicOff, Send, Trash2, Volume2 } from 'lucide-react'
import { chat } from '../utils/api'
import { createRecognition, speakProfile, stopSpeaking } from '../utils/speech'
import { useProfile } from '../context/ProfileContext'

export default function AssistantTab({ setActive }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello! I’m your accessibility companion. Ask anything, or say hands-free commands like "describe this", "read it again", "make it simpler", "open captions", or "help me with a task".',
      mode: 'local',
    },
  ])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const [handsFree, setHandsFree] = useState(false)
  const rec = useRef(null)
  const { profile, update } = useProfile()

  useEffect(
    () => () => {
      rec.current?.stop()
      stopSpeaking()
    },
    []
  )

  function handleVoiceCommand(spoken) {
    const q = spoken.toLowerCase().trim()
    if (q.includes('describe this') || q.includes('open vision') || q.includes('use camera')) {
      speakProfile('Opening Vision camera mode.', profile)
      setActive?.('vision')
      return true
    }
    if (q.includes('read it again') || q.includes('repeat that')) {
      const last = [...messages].reverse().find((m) => m.role === 'assistant')
      if (last) speakProfile(last.content, profile)
      return true
    }
    if (q.includes('make it simpler') || q.includes('simplify')) {
      speakProfile('Opening Simplify mode.', profile)
      setActive?.('simplify')
      return true
    }
    if (q.includes('open captions') || q.includes('live captions')) {
      speakProfile('Opening Live Captions.', profile)
      setActive?.('hearing')
      return true
    }
    if (q.includes('task helper') || q.includes('help me with a task')) {
      speakProfile('Opening Task Helper.', profile)
      setActive?.('tasks')
      return true
    }
    return false
  }

  async function send(overrideText = null) {
    const msg = (overrideText ?? text).trim()
    if (!msg || busy) return
    if (handleVoiceCommand(msg)) {
      setText('')
      return
    }
    const history = messages.slice(-10).map((m) => ({ role: m.role, content: m.content }))
    setMessages((m) => [...m, { role: 'user', content: msg }])
    if (!overrideText) setText('')
    setBusy(true)
    const result = await chat(msg, history, {
      responseLength: profile.responseLength,
      language: profile.language,
    })
    setMessages((m) => [...m, { role: 'assistant', content: result.response, mode: result.mode }])
    setBusy(false)
    if (handsFree || profile.voiceAssistEnabled) {
      speakProfile(result.response, profile)
    }
  }

  function dictate() {
    if (listening) {
      rec.current?.stop()
      setListening(false)
      return
    }
    const r = createRecognition(
      (t, isFinal) => {
        setText(t)
        if (isFinal && handsFree && t.trim()) {
          rec.current?.stop()
          setListening(false)
          send(t)
        }
      },
      () => setListening(false),
      profile.language
    )
    if (!r) {
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: 'Speech recognition is not supported in this browser. You can type your message instead.',
        },
      ])
      return
    }
    rec.current = r
    r.start()
    setListening(true)
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_290px]">
      <section className="card flex min-h-[68vh] flex-col">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-100 p-3 text-indigo-700">
              <Bot />
            </div>
            <div>
              <h2 className="text-xl font-bold">Voice &amp; AI assistant</h2>
              <p className="muted text-sm">Hands-free commands + Gemini responses</p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={handsFree}
              onChange={(e) => setHandsFree(e.target.checked)}
            />
            Hands-free auto-send &amp; speak
          </label>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto py-3" aria-live="polite">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`max-w-[90%] rounded-2xl p-4 ${
                m.role === 'user' ? 'ml-auto bg-indigo-600 text-white' : 'surface'
              }`}
            >
              <p className="whitespace-pre-wrap">{m.content}</p>
              <div className="mt-2 flex items-center justify-between gap-3 text-xs opacity-75">
                <span>{m.mode === 'offline' ? 'Offline response' : m.role === 'user' ? 'You' : 'Assistant'}</span>
                {m.role === 'assistant' && (
                  <button type="button" className="underline" onClick={() => speakProfile(m.content, profile)}>
                    <Volume2 size={13} className="mr-1 inline" /> Speak response
                  </button>
                )}
              </div>
            </div>
          ))}
          {busy && (
            <p className="muted text-sm" role="status">
              Thinking…
            </p>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="chat-input">
            Your message
          </label>
          <input
            id="chat-input"
            className="field min-w-0 flex-1"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), send())}
            placeholder="Ask anything or say a command…"
          />
          <button
            type="button"
            className={`btn ${listening ? 'btn-primary' : 'btn-quiet'}`}
            onClick={dictate}
            aria-pressed={listening}
            aria-label={listening ? 'Stop voice input' : 'Start voice input'}
          >
            {listening ? <MicOff /> : <Mic />}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => send()} disabled={busy || !text.trim()}>
            <Send size={18} /> Send
          </button>
        </div>

        <button
          type="button"
          className="mt-3 self-start text-sm underline"
          onClick={() => {
            stopSpeaking()
            setMessages([])
          }}
        >
          <Trash2 size={14} className="mr-1 inline" /> Clear conversation
        </button>
      </section>

      <aside className="card h-fit space-y-4">
        <div>
          <h3 className="font-bold">Voice commands</h3>
          <ul className="muted mt-2 list-disc space-y-1 pl-5 text-sm">
            <li>"Describe this"</li>
            <li>"Read it again"</li>
            <li>"Make it simpler"</li>
            <li>"Open captions"</li>
            <li>"Help me with a task"</li>
          </ul>
        </div>

        <div className="border-t pt-3">
          <h4 className="font-semibold">Quick speech controls</h4>
          <label className="mt-2 block text-xs font-medium" htmlFor="quick-speed">
            Speed: {profile.audioSpeed}x
          </label>
          <input
            id="quick-speed"
            type="range"
            min="0.6"
            max="1.5"
            step="0.1"
            value={profile.audioSpeed}
            onChange={(e) => update('audioSpeed', Number(e.target.value))}
            className="w-full"
          />
          <label className="mt-2 block text-xs font-medium" htmlFor="quick-pitch">
            Pitch: {profile.audioPitch}
          </label>
          <input
            id="quick-pitch"
            type="range"
            min="0.5"
            max="1.5"
            step="0.1"
            value={profile.audioPitch}
            onChange={(e) => update('audioPitch', Number(e.target.value))}
            className="w-full"
          />
        </div>
      </aside>
    </div>
  )
}
