import { createRoot } from 'react-dom/client'
import '@fontsource-variable/fredoka'
import './styles.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(<App />)

if ('serviceWorker' in navigator && import.meta.env.PROD && window.top === window) {
  navigator.serviceWorker.register('./sw.js').catch(() => {})
}
