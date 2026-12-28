import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { translatePhrase } from './phrases'

const STORAGE_KEY = 'zo-lang'
const LanguageContext = createContext({
  lang: 'en',
  setLang: () => {},
  t: (value) => value,
})

function readStoredLang() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'es' || stored === 'en') return stored
  } catch {
    /* ignore */
  }
  return 'en'
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() =>
    typeof window === 'undefined' ? 'en' : readStoredLang(),
  )

  const setLang = (next) => {
    const value = next === 'es' ? 'es' : 'en'
    setLangState(value)
    try {
      window.localStorage.setItem(STORAGE_KEY, value)
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    document.documentElement.lang = lang === 'es' ? 'es' : 'en'
  }, [lang])

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t: (text) => translatePhrase(text, lang),
    }),
    [lang],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  return useContext(LanguageContext)
}
