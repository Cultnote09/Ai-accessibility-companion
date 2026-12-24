import React, { useEffect, useRef, useState } from 'react'
import { BookOpen, Copy, Pause, Play, Upload, Volume2 } from 'lucide-react'
import { simplify } from '../utils/api'
import { speakProfile, stopSpeaking } from '../utils/speech'
import { useProfile } from '../context/ProfileContext'

export default function SimplifyTab() {
  const [text, setText] = useState('')
  const [outputMode, setOutputMode] = useState('plain')
  const [readingLevel, setReadingLevel] = useState('simple')
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [index, setIndex] = useState(-1)
  const [reading, setReading] = useState(false)
  const [fileError, setFileError] = useState('')
  const fileInput = useRef(null)
  const { profile } = useProfile()

  useEffect(() => () => stopSpeaking(), [])

  async function run() {
    if (!text.trim()) return
    setBusy(true)
    setIndex(-1)
    const r = await simplify(text, outputMode, readingLevel)
    setResult(r)
    setBusy(false)
  }

  function handleDocUpload(f) {
    if (!f) return
    if (f.size > 512 * 1024) {
      setFileError('Please upload a text document under 512 KB.')
      return
    }
    setFileError('')
    const reader = new FileReader()
    reader.onload = () => {
      const content = String(reader.result || '').slice(0, 12000)
      setText(content)
      setResult(null)
    }
    reader.readAsText(f)
  }

  function readNext(i = 0) {
    if (!result?.sentences?.length || i >= result.sentences.length) {
      setReading(false)
      setIndex(-1)
      return
    }
    setIndex(i)
    setReading(true)
    speakProfile(result.sentences[i], profile, () => readNext(i + 1))
  }

  const isDyslexia = outputMode === 'dyslexia'

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="card">
        <div className="flex items-center gap-3">
          <BookOpen className="text-indigo-600" />
          <h2 className="text-xl font-bold">Simplify anything</h2>
        </div>
        <p className="muted mt-2">
          Paste text or upload a document, then choose your preferred format and reading level.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="output-mode" className="block text-sm font-semibold">
              Format
            </label>
            <select
              id="output-mode"
              className="field mt-1"
              value={outputMode}
              onChange={(e) => setOutputMode(e.target.value)}
            >
              <option value="plain">Plain-language rewrite</option>
              <option value="summary">Short summary</option>
              <option value="steps">Step-by-step breakdown</option>
              <option value="dyslexia">Dyslexia-friendly format</option>
            </select>
          </div>
          <div>
            <label htmlFor="reading-level" className="block text-sm font-semibold">
              Reading level
            </label>
            <select
              id="reading-level"
              className="field mt-1"
              value={readingLevel}
              onChange={(e) => setReadingLevel(e.target.value)}
            >
              <option value="simple">Simple</option>
              <option value="standard">Standard</option>
              <option value="detailed">Detailed</option>
            </select>
          </div>
        </div>

        <label htmlFor="source-text" className="mt-4 block font-semibold">
          Text or document content
        </label>
        <textarea
          id="source-text"
          className="field mt-2 min-h-56"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste text here, or upload a .txt / .md / .csv document…"
        />

        <input
          ref={fileInput}
          type="file"
          className="sr-only"
          accept=".txt,.md,.csv,.json,.log,text/plain"
          onChange={(e) => handleDocUpload(e.target.files[0])}
        />

        {fileError && (
          <p className="mt-2 text-sm text-red-700" role="alert">
            {fileError}
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={run} disabled={busy || !text.trim()}>
            {busy ? 'Simplifying…' : 'Simplify'}
          </button>
          <button type="button" className="btn btn-quiet" onClick={() => fileInput.current?.click()}>
            <Upload size={17} /> Upload document
          </button>
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => {
              setText('')
              setResult(null)
            }}
          >
            Clear
          </button>
        </div>
      </section>

      <section
        className={`card ${isDyslexia ? 'font-atkinson bg-[#fff8e9] text-[#3d3021]' : ''}`}
        style={isDyslexia ? { letterSpacing: '0.05em', lineHeight: 1.9 } : undefined}
      >
        <h3 className="text-lg font-bold">Simplified output</h3>
        {result ? (
          <>
            <p className="muted mt-1 text-xs">
              {result.mode === 'gemini' ? 'Gemini-assisted result' : 'Local fallback result'} · {result.reading_level} level
            </p>
            <div className="mt-4 space-y-3">
              {result.sentences.map((s, i) => (
                <p
                  key={i}
                  className={`rounded-lg p-2 ${index === i ? 'bg-yellow-200 text-slate-950 font-semibold' : ''}`}
                >
                  {s}
                </p>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => navigator.clipboard?.writeText(result.simplified)}
              >
                <Copy size={17} /> Copy
              </button>
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => speakProfile(result.simplified, profile)}
              >
                <Volume2 size={17} /> Read all
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => (reading ? (stopSpeaking(), setReading(false), setIndex(-1)) : readNext(0))}
              >
                {reading ? <Pause size={17} /> : <Play size={17} />}
                {reading ? 'Stop reading' : 'Read sentence by sentence'}
              </button>
            </div>
          </>
        ) : (
          <p className="muted mt-4">Your simplified text will appear here.</p>
        )}
      </section>
    </div>
  )
}
