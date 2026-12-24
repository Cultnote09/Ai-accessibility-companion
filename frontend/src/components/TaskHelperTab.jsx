import React, { useEffect, useRef, useState } from 'react'
import { Bell, CheckCircle2, ChevronLeft, ChevronRight, HelpCircle, ListChecks, Mic, Volume2 } from 'lucide-react'
import { breakDownTask, getTaskHelp } from '../utils/api'
import { announce, createRecognition, speakProfile, stopSpeaking } from '../utils/speech'
import { useProfile } from '../context/ProfileContext'

export default function TaskHelperTab() {
  const { profile } = useProfile()
  const [goal, setGoal] = useState('')
  const [steps, setSteps] = useState([])
  const [stepIdx, setStepIdx] = useState(0)
  const [stuckAdvice, setStuckAdvice] = useState('')
  const [busy, setBusy] = useState(false)
  const [reminderOn, setReminderOn] = useState(false)
  const [reminderMsg, setReminderMsg] = useState('')
  const [listening, setListening] = useState(false)
  const rec = useRef(null)

  useEffect(() => () => {
    rec.current?.stop()
    stopSpeaking()
  }, [])

  useEffect(() => {
    if (!reminderOn || !steps.length) return
    const id = setInterval(() => {
      const msg = `Gentle reminder: You are on step ${stepIdx + 1}: ${steps[stepIdx]}`
      setReminderMsg(msg)
      announce(msg)
      if (profile.voiceAssistEnabled) speakProfile(msg, profile)
    }, 60000)
    return () => clearInterval(id)
  }, [reminderOn, steps, stepIdx, profile])

  async function startGoal(e) {
    e?.preventDefault()
    if (!goal.trim() || busy) return
    setBusy(true)
    setStuckAdvice('')
    setReminderMsg('')
    const res = await breakDownTask(goal.trim(), profile.language)
    setSteps(res.steps || [])
    setStepIdx(0)
    setBusy(false)
    if (res.steps?.[0]) {
      announce(`Step 1 of ${res.steps.length}: ${res.steps[0]}`)
    }
  }

  async function handleStuck() {
    if (!steps.length || busy) return
    setBusy(true)
    const res = await getTaskHelp(goal, steps[stepIdx], stepIdx)
    setStuckAdvice(res.advice)
    setBusy(false)
    announce('Simpler tip ready.')
    if (profile.voiceAssistEnabled) speakProfile(res.advice, profile)
  }

  function dictateGoal() {
    if (listening) {
      rec.current?.stop()
      setListening(false)
      return
    }
    const r = createRecognition((t) => setGoal(t), () => setListening(false), profile.language)
    if (!r) return
    rec.current = r
    r.start()
    setListening(true)
  }

  const currentStep = steps[stepIdx]
  const isLast = steps.length > 0 && stepIdx === steps.length - 1

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="card">
        <div className="flex items-center gap-3">
          <ListChecks className="text-indigo-600" />
          <h2 className="text-xl font-bold">Task helper</h2>
        </div>
        <p className="muted mt-2">
          Describe any goal, and I’ll break it into small numbered steps — shown one at a time so it never feels overwhelming.
        </p>

        <form onSubmit={startGoal} className="mt-4 space-y-3">
          <label htmlFor="goal-input" className="block font-semibold">
            What would you like to do?
          </label>
          <div className="flex gap-2">
            <input
              id="goal-input"
              className="field flex-1"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g., Prepare my morning medication, or fill out a form…"
            />
            <button
              type="button"
              className={`btn ${listening ? 'btn-primary' : 'btn-quiet'}`}
              onClick={dictateGoal}
              aria-label="Speak your goal"
            >
              <Mic size={18} />
            </button>
          </div>
          <button type="submit" className="btn btn-primary w-full" disabled={busy || !goal.trim()}>
            {busy && !steps.length ? 'Breaking into steps…' : 'Break into small steps'}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap gap-2">
          {['Make a cup of tea safely', 'Organize my desk in 5 minutes', 'Prepare for a doctor appointment'].map(
            (sample) => (
              <button
                key={sample}
                type="button"
                className="btn btn-quiet text-xs"
                onClick={() => setGoal(sample)}
              >
                {sample}
              </button>
            )
          )}
        </div>
      </section>

      <section className="card" aria-live="polite">
        {steps.length ? (
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-indigo-700">
                STEP {stepIdx + 1} OF {steps.length}
              </span>
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={reminderOn}
                  onChange={(e) => setReminderOn(e.target.checked)}
                />
                <Bell size={14} /> Gentle reminder (1 min)
              </label>
            </div>

            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full bg-indigo-600 transition-all"
                style={{ width: `${((stepIdx + 1) / steps.length) * 100}%` }}
              />
            </div>

            <div className="surface mt-5 rounded-2xl p-5">
              <p className="text-xl font-bold leading-relaxed">{currentStep}</p>
            </div>

            {reminderMsg && (
              <p className="mt-3 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-950" role="status">
                {reminderMsg}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => speakProfile(`Step ${stepIdx + 1}: ${currentStep}`, profile)}
              >
                <Volume2 size={18} /> Read step
              </button>
              <button
                type="button"
                className="btn btn-quiet"
                disabled={busy}
                onClick={handleStuck}
              >
                <HelpCircle size={18} /> I’m stuck
              </button>
            </div>

            {stuckAdvice && (
              <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
                <p className="font-bold">Smaller helper tip:</p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{stuckAdvice}</p>
              </div>
            )}

            <div className="mt-6 flex items-center justify-between gap-3">
              <button
                type="button"
                className="btn btn-quiet"
                disabled={stepIdx === 0}
                onClick={() => {
                  setStepIdx((i) => Math.max(0, i - 1))
                  setStuckAdvice('')
                }}
              >
                <ChevronLeft size={18} /> Previous
              </button>

              {isLast ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    announce('Goal completed! Well done.')
                    setSteps([])
                    setGoal('')
                    setStuckAdvice('')
                  }}
                >
                  <CheckCircle2 size={18} /> Finish goal
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const next = stepIdx + 1
                    setStepIdx(next)
                    setStuckAdvice('')
                    announce(`Step ${next + 1}: ${steps[next]}`)
                  }}
                >
                  Next step <ChevronRight size={18} />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="py-8 text-center">
            <ListChecks size={36} className="mx-auto text-indigo-600" />
            <h3 className="mt-3 text-lg font-bold">One step at a time</h3>
            <p className="muted mt-1 text-sm">
              Enter a goal on the left to start. You can ask for smaller steps anytime with the "I’m stuck" button.
            </p>
          </div>
        )}
      </section>
    </div>
  )
}
