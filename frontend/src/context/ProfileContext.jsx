import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'

export const STORAGE_KEY = 'inclusive_companion_profile_v1'

export const DEFAULT_PROFILE = Object.freeze({
  theme: 'light',
  fontFamily: 'inter',
  fontScale: 1,
  letterSpacing: 0,
  lineHeight: 1.5,
  contrastMode: 'normal',
  reducedMotion: false,
  touchTargetSize: 48,
  audioSpeed: 1,
  audioPitch: 1,
  voiceURI: '',
  responseLength: 'standard',
  language: 'en-US',
  preferredInput: 'touch',
  needs: [],
  dwellTapEnabled: false,
  dwellTapDuration: 800,
  readingAssistEnabled: false,
  captionsEnabled: true,
  voiceAssistEnabled: false,
})

const allowed = {
  theme: ['light', 'dark', 'warm'],
  fontFamily: ['inter', 'lexend', 'atkinson'],
  contrastMode: ['normal', 'high'],
  responseLength: ['concise', 'standard', 'detailed'],
  preferredInput: ['touch', 'keyboard', 'voice'],
}

const VALID_NEEDS = ['vision', 'hearing', 'motor', 'cognitive', 'speech']

export function validateProfile(value) {
  const p = { ...DEFAULT_PROFILE, ...(value || {}) }
  for (const [key, values] of Object.entries(allowed)) {
    if (!values.includes(p[key])) p[key] = DEFAULT_PROFILE[key]
  }
  p.fontScale = clamp(Number(p.fontScale), 0.85, 1.8, 1)
  p.letterSpacing = clamp(Number(p.letterSpacing), 0, 0.12, 0)
  p.lineHeight = clamp(Number(p.lineHeight), 1.2, 2.2, 1.5)
  p.touchTargetSize = Math.round(clamp(Number(p.touchTargetSize), 48, 72, 48))
  p.audioSpeed = clamp(Number(p.audioSpeed), 0.6, 1.5, 1)
  p.audioPitch = clamp(Number(p.audioPitch), 0.5, 1.5, 1)
  p.dwellTapDuration = Math.round(clamp(Number(p.dwellTapDuration), 500, 3000, 800))
  p.voiceURI = typeof p.voiceURI === 'string' ? p.voiceURI : ''
  p.language = typeof p.language === 'string' && p.language.trim() ? p.language : 'en-US'
  p.needs = Array.isArray(p.needs) ? p.needs.filter((n) => VALID_NEEDS.includes(n)) : []
  ;['reducedMotion', 'dwellTapEnabled', 'readingAssistEnabled', 'captionsEnabled', 'voiceAssistEnabled'].forEach(
    (k) => (p[k] = Boolean(p[k]))
  )
  return Object.fromEntries(Object.keys(DEFAULT_PROFILE).map((k) => [k, p[k]]))
}

function clamp(n, min, max, fallback) {
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}

const ProfileContext = createContext(null)

export function ProfileProvider({ children }) {
  const [profile, setProfile] = useState(() => {
    try {
      return validateProfile(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'))
    } catch {
      return { ...DEFAULT_PROFILE }
    }
  })
  const [onboarded, setOnboarded] = useState(() => localStorage.getItem(STORAGE_KEY) !== null)

  useEffect(() => {
    const p = validateProfile(profile)
    const root = document.documentElement
    root.lang = p.language
    root.classList.toggle('dark-theme', p.theme === 'dark')
    root.classList.toggle('warm-theme', p.theme === 'warm')
    root.classList.toggle('high-contrast', p.contrastMode === 'high')
    root.classList.toggle('reduce-motion', p.reducedMotion)
    root.classList.remove('font-inter', 'font-lexend', 'font-atkinson')
    root.classList.add(`font-${p.fontFamily}`)
    root.style.setProperty('--app-font-scale', p.fontScale)
    root.style.setProperty('--app-letter-spacing', `${p.letterSpacing}em`)
    root.style.setProperty('--app-line-height', p.lineHeight)
    root.style.setProperty('--app-control-size', `${p.touchTargetSize}px`)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(p))
    } catch {
      /* storage may be disabled */
    }
  }, [profile])

  const update = (key, value) => setProfile((prev) => validateProfile({ ...prev, [key]: value }))
  const reset = () => setProfile({ ...DEFAULT_PROFILE })
  const value = useMemo(
    () => ({ profile, update, setProfile: (p) => setProfile(validateProfile(p)), reset, onboarded, setOnboarded }),
    [profile, onboarded]
  )
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
}

export function useProfile() {
  const value = useContext(ProfileContext)
  if (!value) throw new Error('useProfile must be inside ProfileProvider')
  return value
}
