import React, { useEffect, useRef, useState } from 'react'
import { useProfile } from '../context/ProfileContext'
import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react'

const NEED_OPTIONS = [
  ['vision', 'Vision support (larger text, high contrast, spoken output)'],
  ['hearing', 'Hearing support (live captions, visual cards)'],
  ['motor', 'Motor support (larger buttons, dwell-to-click, keyboard)'],
  ['cognitive', 'Cognitive support (plain language, step-by-step tasks)'],
  ['speech', 'Speech support (text communication cards, shortcuts)'],
]

const steps = [
  {
    title: 'Optional: Tell us what helps you most',
    desc: 'Select any areas you want tailored — or skip anytime.',
    type: 'needs',
  },
  {
    title: 'How do you prefer to see?',
    desc: 'Choose visual adjustments that make content more comfortable.',
    items: [
      ['fontScale', 'Larger text', 1.2],
      ['contrastMode', 'High contrast', 'high'],
      ['theme', 'Warm appearance', 'warm'],
      ['fontFamily', 'Dyslexia-friendly font', 'atkinson'],
      ['letterSpacing', 'More letter spacing', 0.06],
    ],
  },
  {
    title: 'How do you prefer to interact & listen?',
    desc: 'Choose controls that make navigation and speech easier.',
    items: [
      ['touchTargetSize', 'Larger controls', 60],
      ['reducedMotion', 'Reduce animation', true],
      ['dwellTapEnabled', 'Enable dwell-to-activate', true],
      ['captionsEnabled', 'Show captions', true],
      ['voiceAssistEnabled', 'Spoken responses', true],
      ['audioSpeed', 'Slower speech', 0.85],
    ],
  },
  {
    title: 'Your experience is ready',
    desc: 'You can change any preference later in Settings.',
    items: [],
  },
]

export default function OnboardingModal({ onClose }) {
  const { profile, update, setOnboarded } = useProfile()
  const [step, setStep] = useState(0)
  const [selected, setSelected] = useState({})
  const [needs, setNeeds] = useState(profile.needs || [])
  const dialog = useRef(null)

  useEffect(() => {
    dialog.current?.focus()
    const fn = (e) => {
      if (e.key === 'Escape') onClose?.()
      if (e.key === 'Tab' && dialog.current) {
        const els = [...dialog.current.querySelectorAll('button,[href],input,select,[tabindex="0"]')].filter(
          (x) => !x.disabled
        )
        if (!els.length) return
        if (e.shiftKey && document.activeElement === els[0]) {
          e.preventDefault()
          els.at(-1).focus()
        } else if (!e.shiftKey && document.activeElement === els.at(-1)) {
          e.preventDefault()
          els[0].focus()
        }
      }
    }
    document.addEventListener('keydown', fn)
    return () => document.removeEventListener('keydown', fn)
  }, [step, onClose])

  const toggleNeed = (key) => {
    setNeeds((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }

  const toggle = (item) => {
    const [key, , value] = item
    setSelected((s) => ({ ...s, [key]: s[key] === undefined ? value : undefined }))
  }

  const finish = () => {
    update('needs', needs)
    if (needs.includes('vision') && selected.fontScale === undefined) update('fontScale', 1.2)
    if (needs.includes('motor') && selected.touchTargetSize === undefined) update('touchTargetSize', 60)
    if (needs.includes('cognitive') && selected.responseLength === undefined) update('responseLength', 'concise')
    if (needs.includes('hearing')) update('captionsEnabled', true)
    Object.entries(selected).forEach(([k, v]) => {
      if (v !== undefined) update(k, v)
    })
    setOnboarded(true)
    onClose?.()
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-3" role="presentation">
      <section
        ref={dialog}
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wizard-title"
        className="surface max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <span className="text-sm font-semibold text-brand">PERSONALIZE YOUR EXPERIENCE · {step + 1}/4</span>
          <button type="button" className="btn btn-quiet" aria-label="Skip onboarding" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="mb-6 h-2 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full bg-brand transition-all" style={{ width: `${(step + 1) * 25}%` }} />
        </div>

        <h2 id="wizard-title" className="text-2xl font-bold">
          {steps[step].title}
        </h2>
        <p className="muted mt-2">{steps[step].desc}</p>

        {steps[step].type === 'needs' ? (
          <div className="mt-5 grid gap-2">
            {NEED_OPTIONS.map(([key, label]) => {
              const active = needs.includes(key)
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleNeed(key)}
                  aria-pressed={active}
                  className={`btn justify-between text-left ${
                    active ? 'border-brand bg-indigo-50 text-indigo-950' : 'btn-quiet'
                  }`}
                >
                  <span>{label}</span>
                  {active && <Check size={18} />}
                </button>
              )
            })}
          </div>
        ) : step < 3 ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {steps[step].items.map((item) => {
              const [key, label] = item
              const active = selected[key] !== undefined
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggle(item)}
                  aria-pressed={active}
                  className={`btn min-h-16 justify-between text-left ${
                    active ? 'border-brand bg-indigo-50 text-indigo-950' : 'btn-quiet'
                  }`}
                >
                  <span>{label}</span>
                  {active && <Check size={18} />}
                </button>
              )
            })}
          </div>
        ) : (
          <div className="surface mt-6 rounded-2xl p-4">
            <p className="font-semibold">Your preferences are saved on this device.</p>
            <p className="muted mt-1 text-sm">
              You can review and change them at any time. No account is required.
            </p>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between">
          <button type="button" className="btn btn-quiet" onClick={() => (step ? setStep(step - 1) : onClose?.())}>
            <ChevronLeft size={18} /> {step ? 'Back' : 'Skip'}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => (step === 3 ? finish() : setStep(step + 1))}>
            {step === 3 ? 'Finish' : 'Continue'} <ChevronRight size={18} />
          </button>
        </div>
      </section>
    </div>
  )
}
