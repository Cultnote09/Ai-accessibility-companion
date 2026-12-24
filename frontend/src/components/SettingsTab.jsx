import React, { useEffect, useRef, useState } from 'react'
import { Download, RotateCcw, Upload } from 'lucide-react'
import { DEFAULT_PROFILE, useProfile, validateProfile } from '../context/ProfileContext'
import { getVoices } from '../utils/speech'

export default function SettingsTab({ replayWizard }) {
  const { profile, update, reset } = useProfile()
  const file = useRef(null)
  const [voices, setVoices] = useState(() => getVoices())

  useEffect(() => {
    const sync = () => setVoices(getVoices())
    sync()
    window.speechSynthesis?.addEventListener?.('voiceschanged', sync)
    return () => window.speechSynthesis?.removeEventListener?.('voiceschanged', sync)
  }, [])

  const voiceOptions = [
    ['', 'System Default Voice'],
    ...voices.map((v) => [v.voiceURI, `${v.name} (${v.lang})`]),
  ]

  const controls = [
    ['theme', 'Appearance', 'select', [['light', 'Light'], ['dark', 'Dark'], ['warm', 'Warm']]],
    ['contrastMode', 'Contrast', 'select', [['normal', 'Standard'], ['high', 'High contrast']]],
    ['fontFamily', 'Reading font', 'select', [['inter', 'Inter'], ['lexend', 'Lexend'], ['atkinson', 'Atkinson Hyperlegible']]],
    ['fontScale', 'Text size', 'range', 0.85, 1.8, 0.05],
    ['letterSpacing', 'Letter spacing', 'range', 0, 0.12, 0.01],
    ['lineHeight', 'Line height', 'range', 1.2, 2.2, 0.1],
    ['reducedMotion', 'Reduce motion', 'check'],
    ['touchTargetSize', 'Touch target size', 'range', 48, 72, 4],
    ['responseLength', 'AI response length', 'select', [['concise', 'Concise'], ['standard', 'Standard'], ['detailed', 'Detailed']]],
    ['language', 'Language', 'select', [['en-US', 'English (US)'], ['en-IN', 'English (India)'], ['en-GB', 'English (UK)'], ['hi-IN', 'Hindi'], ['es-ES', 'Spanish']]],
    ['preferredInput', 'Preferred input method', 'select', [['touch', 'Touch / Mouse'], ['keyboard', 'Keyboard'], ['voice', 'Voice']]],
    ['voiceURI', 'Speech voice', 'select', voiceOptions],
    ['audioSpeed', 'Speech speed', 'range', 0.6, 1.5, 0.05],
    ['audioPitch', 'Speech pitch', 'range', 0.5, 1.5, 0.1],
    ['dwellTapEnabled', 'Dwell-to-activate', 'check'],
    ['dwellTapDuration', 'Dwell duration (ms)', 'range', 500, 3000, 100],
    ['readingAssistEnabled', 'Reading assistance', 'check'],
    ['captionsEnabled', 'Captions enabled', 'check'],
    ['voiceAssistEnabled', 'Auto-speak AI responses', 'check'],
  ]

  function exportProfile() {
    const blob = new Blob([JSON.stringify({ version: 2, profile }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'inclusive-accessibility-profile.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  function importProfile(f) {
    const r = new FileReader()
    r.onload = () => {
      try {
        const data = JSON.parse(r.result)
        const p = validateProfile(data.profile || data)
        Object.keys(DEFAULT_PROFILE).forEach((k) => update(k, p[k]))
      } catch {
        alert('This profile file is invalid. No settings were changed.')
      }
    }
    r.readAsText(f)
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
      <section className="card">
        <h2 className="text-xl font-bold">Accessibility settings</h2>
        <p className="muted mt-1">Changes apply immediately and are saved locally in this browser.</p>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {controls.map(([key, label, type, ...args]) => (
            <div key={key} className="surface rounded-xl p-4">
              <label className="font-semibold" htmlFor={`setting-${key}`}>
                {label}
              </label>
              {type === 'select' ? (
                <select
                  id={`setting-${key}`}
                  className="field mt-2"
                  value={profile[key]}
                  onChange={(e) => update(key, e.target.value)}
                >
                  {args[0].map(([v, l]) => (
                    <option value={v} key={v}>
                      {l}
                    </option>
                  ))}
                </select>
              ) : type === 'check' ? (
                <input
                  id={`setting-${key}`}
                  className="ml-3 h-5 w-5 align-middle"
                  type="checkbox"
                  checked={profile[key]}
                  onChange={(e) => update(key, e.target.checked)}
                />
              ) : (
                <>
                  <input
                    id={`setting-${key}`}
                    className="mt-3 w-full"
                    type="range"
                    min={args[0]}
                    max={args[1]}
                    step={args[2]}
                    value={profile[key]}
                    onChange={(e) => update(key, Number(e.target.value))}
                  />
                  <p className="muted text-sm">
                    {profile[key]}
                    {key === 'fontScale' ? '×' : key === 'letterSpacing' ? ' em' : ''}
                  </p>
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      <aside className="card h-fit">
        <h3 className="font-bold">Profile management</h3>
        <p className="muted mt-2 text-sm">
          Your preferences stay in browser localStorage. No account is required.
        </p>
        <div className="mt-4 grid gap-2">
          <button type="button" className="btn btn-quiet" onClick={exportProfile}>
            <Download size={17} /> Export profile
          </button>
          <button type="button" className="btn btn-quiet" onClick={() => file.current?.click()}>
            <Upload size={17} /> Import profile
          </button>
          <input
            ref={file}
            className="sr-only"
            type="file"
            accept="application/json"
            onChange={(e) => e.target.files[0] && importProfile(e.target.files[0])}
          />
          <button type="button" className="btn btn-quiet" onClick={replayWizard}>
            Replay onboarding
          </button>
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => {
              if (confirm('Reset all accessibility preferences to defaults?')) reset()
            }}
          >
            <RotateCcw size={17} /> Reset preferences
          </button>
        </div>
        <SOSContact />
      </aside>
    </div>
  )
}

function SOSContact() {
  const [contact, setContact] = useState(() => localStorage.getItem('iac_sos_contact') || '')
  return (
    <div className="mt-6 border-t pt-4">
      <label className="font-semibold" htmlFor="sos-contact">
        Emergency contact phone
      </label>
      <input
        id="sos-contact"
        className="field mt-2"
        value={contact}
        onChange={(e) => {
          setContact(e.target.value)
          localStorage.setItem('iac_sos_contact', e.target.value)
        }}
        placeholder="+91…"
      />
      <p className="muted mt-2 text-xs">Saved only in this browser. No message is sent automatically.</p>
    </div>
  )
}
