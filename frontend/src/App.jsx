import React, { useEffect, useState } from 'react'
import {
  Accessibility,
  BookOpen,
  Bot,
  Captions,
  Eye,
  Home,
  ListChecks,
  MousePointer2,
  Settings,
} from 'lucide-react'
import { useProfile } from './context/ProfileContext'
import OnboardingModal from './components/OnboardingModal'
import AssistantTab from './components/AssistantTab'
import VisionTab from './components/VisionTab'
import SimplifyTab from './components/SimplifyTab'
import HearingTab from './components/HearingTab'
import MobilityTab from './components/MobilityTab'
import TaskHelperTab from './components/TaskHelperTab'
import SettingsTab from './components/SettingsTab'

const tabs = [
  ['home', 'Home', Home],
  ['vision', 'Vision', Eye],
  ['hearing', 'Hearing', Captions],
  ['simplify', 'Simplify', BookOpen],
  ['assistant', 'Assistant', Bot],
  ['tasks', 'Tasks', ListChecks],
  ['mobility', 'Mobility', MousePointer2],
  ['settings', 'Settings', Settings],
]

export default function App() {
  const [active, setActive] = useState('home')
  const [wizard, setWizard] = useState(false)
  const { profile, onboarded, setOnboarded } = useProfile()

  useEffect(() => {
    if (!onboarded) setWizard(true)
  }, [onboarded])

  const titles = {
    home: 'Your accessibility space',
    vision: 'Describe what I see',
    hearing: 'Live captions & transcription',
    simplify: 'Simplify anything',
    assistant: 'Voice & AI assistant',
    tasks: 'Task helper',
    mobility: 'Mobility support',
    settings: 'Your preferences',
  }

  return (
    <div className="min-h-screen">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <div id="live-announcer" className="sr-only" aria-live="polite" aria-atomic="true" />

      <header className="surface sticky top-0 z-30 border-x-0 border-t-0">
        <div className="container-app flex min-h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-100 p-2 text-indigo-700">
              <Accessibility />
            </div>
            <div>
              <p className="font-bold leading-tight">Inclusive Accessibility Companion</p>
              <p className="muted hidden text-xs sm:block">Accessibility as the core, not an add-on</p>
            </div>
          </div>
        </div>
      </header>

      <div className="container-app grid gap-6 py-6 md:grid-cols-[220px_1fr]">
        <nav aria-label="Main navigation" className="surface h-fit rounded-2xl p-2 md:sticky md:top-24">
          <ul className="grid grid-cols-4 gap-1 sm:grid-cols-8 md:grid-cols-1">
            {tabs.map(([id, label, Icon]) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => setActive(id)}
                  aria-current={active === id ? 'page' : undefined}
                  className={`flex w-full flex-col items-center justify-center gap-1 rounded-xl px-2 py-3 text-xs font-semibold md:flex-row md:justify-start md:gap-3 md:px-3 md:text-sm ${
                    active === id ? 'bg-indigo-100 text-indigo-950' : 'hover:bg-slate-100'
                  }`}
                >
                  <Icon size={19} />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <main id="main-content" tabIndex="-1" className="min-w-0">
          <div className="mb-6">
            <p className="muted text-sm">YOUR PERSONAL SPACE</p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{titles[active]}</h1>
          </div>
          {active === 'home' && <HomeTab setActive={setActive} profile={profile} />}
          {active === 'vision' && <VisionTab />}
          {active === 'hearing' && <HearingTab />}
          {active === 'simplify' && <SimplifyTab />}
          {active === 'assistant' && <AssistantTab setActive={setActive} />}
          {active === 'tasks' && <TaskHelperTab />}
          {active === 'mobility' && <MobilityTab />}
          {active === 'settings' && <SettingsTab replayWizard={() => setWizard(true)} />}
        </main>
      </div>

      {wizard && (
        <OnboardingModal
          onClose={() => {
            setWizard(false)
            setOnboarded(true)
          }}
        />
      )}
    </div>
  )
}

function HomeTab({ setActive, profile }) {
  const quick = [
    ['vision', 'Describe what I see', 'Capture camera photos, get concise or detailed descriptions, or read text.', Eye],
    ['hearing', 'Live captions', 'Real-time captions with adjustable size, speaker labels, and export.', Captions],
    ['simplify', 'Simplify anything', 'Plain language, summaries, steps, or dyslexia-friendly reading.', BookOpen],
    ['assistant', 'Voice assistant', 'Hands-free voice commands and customizable spoken output.', Bot],
    ['tasks', 'Task helper', 'Break any goal into one small step at a time with "I’m stuck" help.', ListChecks],
    ['mobility', 'Mobility & controls', 'Large controls and dwell-to-activate support.', MousePointer2],
  ]
  return (
    <div>
      <section className="card mb-5 bg-gradient-to-br from-indigo-50 to-white">
        <p className="text-sm font-semibold text-indigo-700">WELCOME</p>
        <h2 className="mt-2 text-2xl font-bold">Make this space work for you.</h2>
        <p className="muted mt-2 max-w-2xl">
          Understand and interact with the world through voice, camera, and text — tailored to your preferences.
        </p>
        <button type="button" className="btn btn-primary mt-4" onClick={() => setActive('settings')}>
          Personalize experience
        </button>
      </section>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold">Core tools</h2>
        <span className="muted text-xs">Choose where to begin</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {quick.map(([id, title, desc, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActive(id)}
            className="card text-left transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="mb-4 inline-flex rounded-xl bg-indigo-100 p-3 text-indigo-700">
              <Icon />
            </div>
            <h3 className="font-bold">{title}</h3>
            <p className="muted mt-1 text-sm">{desc}</p>
            <span className="mt-4 inline-block text-sm font-semibold text-indigo-700">Open tool →</span>
          </button>
        ))}
      </div>

      <section className="card mt-5">
        <h2 className="font-bold">Your current profile</h2>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {[
            ['Theme', profile.theme],
            ['Font', profile.fontFamily],
            ['Text size', `${Math.round(profile.fontScale * 100)}%`],
            ['Contrast', profile.contrastMode],
            ['Input', profile.preferredInput],
            ['Language', profile.language],
          ].map(([a, b]) => (
            <span key={a} className="rounded-full bg-slate-100 px-3 py-2 text-slate-900">
              {a}: <strong>{b}</strong>
            </span>
          ))}
        </div>
      </section>
    </div>
  )
}
