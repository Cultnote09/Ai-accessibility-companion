import React, { useEffect, useRef, useState } from 'react'
import { Camera, FileText, ImagePlus, Sparkles, Volume2, Square, X } from 'lucide-react'
import { describeImage } from '../utils/api'
import { announce, speakProfile, stopSpeaking } from '../utils/speech'
import { useProfile } from '../context/ProfileContext'

export default function VisionTab() {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [result, setResult] = useState('')
  const [detailLevel, setDetailLevel] = useState('concise')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [camera, setCamera] = useState(false)

  const video = useRef(null)
  const stream = useRef(null)
  const input = useRef(null)
  const { profile } = useProfile()

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
      stream.current?.getTracks().forEach((t) => t.stop())
      stopSpeaking()
    },
    [preview]
  )

  function choose(f, autoAnalyze = false, mode = 'concise') {
    if (!f) return
    if (!f.type.startsWith('image/')) {
      setError('Choose an image file (JPG, PNG, WEBP, or GIF).')
      return
    }
    if (f.size > 8 * 1024 * 1024) {
      setError('Image must be 8 MB or smaller.')
      return
    }
    setError('')
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setResult('')
    if (autoAnalyze) {
      analyze(mode, f)
    }
  }

  async function analyze(mode = detailLevel, targetFile = file) {
    if (!targetFile) return
    setBusy(true)
    setError('')
    setDetailLevel(mode)
    announce('Analyzing image, please wait.')
    const r = await describeImage(targetFile, mode)
    setResult(r.description)
    setBusy(false)
    announce('Image description ready.')
    if (profile.voiceAssistEnabled) {
      speakProfile(r.description, profile)
    }
  }

  async function handlePrimaryCameraTap() {
    if (camera) {
      capture()
      return
    }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      setCamera(true)
      setError('')
      setTimeout(() => {
        if (video.current) video.current.srcObject = stream.current
      }, 60)
    } catch {
      setError('Camera access was unavailable. You can upload or drop an image instead.')
    }
  }

  function capture() {
    const v = video.current
    if (!v) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth || 640
    c.height = v.videoHeight || 480
    c.getContext('2d').drawImage(v, 0, 0)
    c.toBlob((b) => {
      if (b) {
        const captured = new File([b], 'camera-capture.jpg', { type: 'image/jpeg' })
        choose(captured, true, detailLevel)
      }
    }, 'image/jpeg')
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
    setCamera(false)
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="card">
        <h2 className="text-xl font-bold">Describe what I see</h2>
        <p className="muted mt-1">
          Tap the large camera button to capture a scene, or upload a photo. Concise descriptions come first, with an option for full detail or reading text.
        </p>

        <button
          type="button"
          className="btn btn-primary mt-4 min-h-16 w-full text-lg"
          onClick={handlePrimaryCameraTap}
        >
          <Camera size={22} />
          {camera ? 'Take Photo & Describe' : 'Open Camera to Capture'}
        </button>

        {camera && (
          <div className="mt-4">
            <video ref={video} autoPlay playsInline className="w-full rounded-xl border" />
            <button
              type="button"
              className="btn btn-quiet mt-2"
              onClick={() => {
                stream.current?.getTracks().forEach((t) => t.stop())
                stream.current = null
                setCamera(false)
              }}
            >
              <X size={18} /> Stop camera
            </button>
          </div>
        )}

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            choose(e.dataTransfer.files[0])
          }}
          className="mt-4 grid min-h-44 place-items-center rounded-2xl border-2 border-dashed border-slate-300 p-5 text-center"
        >
          {preview ? (
            <img src={preview} alt="Selected image preview" className="max-h-60 rounded-xl object-contain" />
          ) : (
            <div>
              <ImagePlus size={32} className="mx-auto text-indigo-600" />
              <p className="mt-2 font-semibold">Or drop an image here</p>
              <p className="muted text-sm">JPG, PNG, WEBP or GIF · up to 8 MB</p>
            </div>
          )}
        </div>

        <input
          ref={input}
          className="sr-only"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(e) => choose(e.target.files[0])}
        />

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn btn-quiet" onClick={() => input.current?.click()}>
            <ImagePlus size={18} /> Choose image
          </button>
          {file && (
            <button
              type="button"
              className="btn btn-quiet"
              onClick={() => {
                setFile(null)
                setPreview('')
                setResult('')
              }}
            >
              <X size={18} /> Clear
            </button>
          )}
        </div>

        {error && (
          <p className="mt-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}

        {file && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              className="btn btn-primary w-full"
              disabled={busy}
              onClick={() => analyze('concise')}
            >
              <Sparkles size={18} />
              {busy && detailLevel === 'concise' ? 'Describing…' : 'Describe briefly'}
            </button>
            <button
              type="button"
              className="btn btn-quiet w-full"
              disabled={busy}
              onClick={() => analyze('read_text')}
            >
              <FileText size={18} />
              {busy && detailLevel === 'read_text' ? 'Reading text…' : 'Read text (signs/labels)'}
            </button>
          </div>
        )}
      </section>

      <section className="card" aria-live="polite">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-bold">
            {detailLevel === 'read_text'
              ? 'Extracted text'
              : detailLevel === 'detailed'
                ? 'Detailed description'
                : 'Concise description'}
          </h3>
        </div>

        {result ? (
          <>
            <p className="mt-4 whitespace-pre-wrap text-lg">{result}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => speakProfile(result, profile)}
              >
                <Volume2 size={18} /> Read aloud
              </button>
              <button type="button" className="btn btn-quiet" onClick={stopSpeaking}>
                <Square size={16} /> Stop
              </button>
              {detailLevel === 'concise' && file && (
                <button
                  type="button"
                  className="btn btn-quiet"
                  disabled={busy}
                  onClick={() => analyze('detailed')}
                >
                  Tell me more
                </button>
              )}
              {detailLevel !== 'read_text' && file && (
                <button
                  type="button"
                  className="btn btn-quiet"
                  disabled={busy}
                  onClick={() => analyze('read_text')}
                >
                  Read text instead
                </button>
              )}
            </div>
          </>
        ) : (
          <p className="muted mt-4">
            Your description will appear here. When text or labels are unclear (such as medication labels or distant street signs), the assistant will state that clearly rather than guessing.
          </p>
        )}
      </section>
    </div>
  )
}
