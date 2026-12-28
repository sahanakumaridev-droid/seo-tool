import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './host-chrome.css'
import './chrome-overrides.css'
import App from './App.jsx'
import BootError from './components/BootError.jsx'
import { LanguageProvider } from './i18n/LanguageContext.jsx'
import './components/voice-dictation.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BootError>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </BootError>
  </StrictMode>,
)
