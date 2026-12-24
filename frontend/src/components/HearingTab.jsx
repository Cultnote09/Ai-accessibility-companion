import React, { useEffect, useRef, useState } from 'react'
import { Captions, Download, Mic, MicOff, Save, Trash2, X } from 'lucide-react'
import { createRecognition, announce } from '../utils/speech'
import { useProfile } from '../context/ProfileContext'

const CARDS = [
  'Hello',
  'Please repeat that.',
  'I need assistance.',
  'Please speak slowly.',
  'I communicate better through text.',
  'Thank you.',
]

const TRANSCRIPTS_KEY = 'iac_saved_transcripts_v1'

export default function HearingTab() {
  const { profile } = useProfile()
  const [captions, setCaptions] = useState([])
  const [interim, setInterim] = useState('')
  const [listening, setListening] = useState(false)
  const [speakerLabel, setSpeakerLabel] = useState('Speaker 1')
  const [captionFontPx, setCaptionFontPx] = useState(20)
  const [highContrastBox, setHighContrastBox] = useState(false)
  const [savedList, setSavedList] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(TRANSCRIPTS_KEY) || '[]')
    } catch {
      return []
    }
  })
  const [full, setFull] = useState('')
  const [statusMsg, setStatusMsg] = useState('')
  const rec = useRef(null)

  useEffect(() => () => rec.current?.stop(), [])

  function toggle() {
    if (listening) {
      rec.current?.stop()
      setListening(false)
      setInterim('')
      return
    }
    const r = createRecognition(
      (text, isFinal) => {
        if (isFinal) {
          setInterim('')
          setCaptions((c) => [
            ...c,
            {
              speaker: speakerLabel.trim() || 'Speaker',
              text: text.trim(),
              time: new Date().toLocaleTimeString(),
            },
          ])
        } else {
          setInterim(text)
        }
      },
      () => setListening(false),
      profile.language
    )
    if (!r) {
      setCaptions((c) => [
        ...c,
        {
          speaker: 'System',
          text: 'Speech recognition is not supported in this browser.',
          time: new Date().toLocaleTimeString(),
        },
      ])
      return
    }
    rec.current = r
    try {
      r.start()
      setListening(true)
      announce('Live captions started.')
    } catch {
      setListening(false)
    }
  }

  function formatTranscript(items) {
    return items.map((c) => `[${c.time}] ${c.speaker}: ${c.text}`).join('\n')
  }

  function saveTranscript() {
    if (!captions.length) return
    const entry = {
      id: Date.now(),
      date: new Date().toLocaleString(),
      lines: captions,
    }
    const next = [entry, ...savedList].slice(0, 20)
    setSavedList(next)
    try {
      localStorage.setItem(TRANSCRIPTS_KEY, JSON.stringify(next))
      setStatusMsg('Transcript saved to this browser.')
    } catch {
      setStatusMsg('Could not save transcript.')
    }
  }

  function exportTranscript() {
    if (!captions.length) return
    const content = formatTranscript(captions)
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `captions-${new Date().toISOString().slice(0, 10)}.txt`
    a.click()
    URL.revokeObjectURL(a.href)
    setStatusMsg('Transcript downloaded as .txt.')
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="card">
        <div className="flex items-center gap-3">
          <Captions className="text-indigo-600" />
          <h2 className="text-xl font-bold">Live captions &amp; transcription</h2>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="speaker-label" className="block text-sm font-semibold">
              Active speaker label
            </label>
            <input
              id="speaker-label"
              className="field mt-1"
              value={speakerLabel}
              onChange={(e) => setSpeakerLabel(e.target.value)}
              placeholder="Speaker 1"
            />
          </div>
          <div>
            <label htmlFor="caption-size" className="block text-sm font-semibold">
              Caption font size ({captionFontPx}px)
            </label>
            <input
              id="caption-size"
              type="range"
              min="16"
              max="40"
              step="2"
              value={captionFontPx}
              onChange={(e) => setCaptionFontPx(Number(e.target.value))}
              className="mt-3 w-full"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4">
          <div className="flex gap-2">
            {['Speaker 1', 'Speaker 2', 'Me'].map((tag) => (
              <button
                key={tag}
                type="button"
                className="btn btn-quiet text-xs"
                onClick={() => setSpeakerLabel(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={highContrastBox}
              onChange={(e) => setHighContrastBox(e.target.checked)}
            />
            High-contrast caption box
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={toggle}>
            {listening ? <MicOff size={18} /> : <Mic size={18} />}
            {listening ? 'Stop captions' : 'Start captions'}
          </button>
          <button type="button" className="btn btn-quiet" onClick={saveTranscript} disabled={!captions.length}>
            <Save size={18} /> Save
          </button>
          <button type="button" className="btn btn-quiet" onClick={exportTranscript} disabled={!captions.length}>
            <Download size={18} /> Export .txt
          </button>
          <button type="button" className="btn btn-quiet" onClick={() => setCaptions([])}>
            <Trash2 size={18} /> Clear
          </button>
        </div>

        {statusMsg && (
          <p className="muted mt-2 text-xs" role="status">
            {statusMsg}
          </p>
        )}

        <div
          className={`mt-4 max-h-80 space-y-3 overflow-auto rounded-2xl border p-4 ${
            highContrastBox ? 'border-white bg-black text-white' : 'surface'
          }`}
          aria-live="polite"
        >
          {captions.map((c, i) => (
            <div key={i} className="border-b border-slate-300/40 pb-2 last:border-b-0">
              <span className="text-xs font-bold uppercase tracking-wide opacity-80">
                {c.speaker} · {c.time}
              </span>
              <p style={{ fontSize: `${captionFontPx}px`, lineHeight: 1.4 }}>{c.text}</p>
            </div>
          ))}
          {interim && (
            <p className="italic opacity-80" style={{ fontSize: `${captionFontPx}px` }}>
              {speakerLabel}: {interim}
            </p>
          )}
          {!captions.length && !interim && (
            <p className="muted">Your live caption log will appear here.</p>
          )}
        </div>
      </section>

      <div className="space-y-5">
        <section className="card">
          <h3 className="text-lg font-bold">Communication cards</h3>
          <p className="muted mt-1">Tap a phrase to show it full screen to someone nearby.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {CARDS.map((c) => (
              <button
                key={c}
                type="button"
                className="btn btn-quiet min-h-20 justify-center text-center text-lg"
                onClick={() => setFull(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </section>

        <section className="card">
          <h3 className="text-lg font-bold">Saved transcripts</h3>
          {savedList.length ? (
            <ul className="mt-3 space-y-2">
              {savedList.map((item) => (
                <li key={item.id} className="surface flex items-center justify-between gap-2 rounded-xl p-3">
                  <div>
                    <p className="text-sm font-semibold">{item.date}</p>
                    <p className="muted text-xs">{item.lines.length} caption lines</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-quiet text-xs"
                    onClick={() => setCaptions(item.lines)}
                  >
                    Load
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted mt-2 text-sm">Saved transcripts will appear here.</p>
          )}
        </section>
      </div>

      {full && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-white p-8 text-center text-slate-950"
          role="dialog"
          aria-modal="true"
          aria-label="Communication card"
        >
          <button type="button" className="btn btn-quiet absolute right-4 top-4" onClick={() => setFull('')}>
            <X /> Close
          </button>
          <p className="max-w-4xl text-4xl font-bold sm:text-6xl">{full}</p>
        </div>
      )}
    </div>
  )
}
