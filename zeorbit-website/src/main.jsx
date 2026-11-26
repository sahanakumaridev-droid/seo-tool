import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './host-chrome.css'
import './chrome-overrides.css'
import App from './App.jsx'
import BootError from './components/BootError.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BootError>
      <App />
    </BootError>
  </StrictMode>,
)
