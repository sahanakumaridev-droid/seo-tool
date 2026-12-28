import { useEffect, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'

function speechSupported() {
  return typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
}

export default function VoiceDictation({ onText, disabled = false }) {
  const { lang, t } = useLanguage()
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  const recRef = useRef(null)

  useEffect(() => () => {
    try {
      recRef.current?.stop()
    } catch {
      /* ignore */
    }
  }, [])

  const stop = () => {
    try {
      recRef.current?.stop()
    } catch {
      /* ignore */
    }
    setListening(false)
  }

  const start = () => {
    setError('')
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Ctor) {
      setError(t('Voice input is not supported in this browser. Please type instead.'))
      return
    }
    const rec = new Ctor()
    rec.lang = lang === 'es' ? 'es-US' : 'en-US'
    rec.interimResults = true
    rec.continuous = false
    rec.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript || '')
        .join(' ')
        .trim()
      if (transcript) onText(transcript, event.results[event.results.length - 1].isFinal)
    }
    rec.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setError(t('Microphone permission is needed to dictate. You can still type.'))
      }
      setListening(false)
    }
    rec.onend = () => setListening(false)
    recRef.current = rec
    try {
      rec.start()
      setListening(true)
    } catch {
      setError(t('Voice input is not supported in this browser. Please type instead.'))
    }
  }

  if (!speechSupported()) {
    return (
      <span className="zo-voice zo-voice-unsupported" title={t('Voice input is not supported in this browser. Please type instead.')}>
        <Mic size={16} aria-hidden />
      </span>
    )
  }

  return (
    <span className="zo-voice">
      <button
        type="button"
        className={`zo-voice-btn${listening ? ' is-listening' : ''}`}
        onClick={listening ? stop : start}
        disabled={disabled}
        aria-pressed={listening}
        aria-label={listening ? t('Stop recording') : t('Speak this field')}
      >
        {listening ? <Square size={14} aria-hidden /> : <Mic size={16} aria-hidden />}
      </button>
      {listening ? <span className="zo-voice-state">{t('Listening')}</span> : null}
      {error ? <span className="zo-voice-error">{error}</span> : null}
    </span>
  )
}
