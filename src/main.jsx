import { createRoot } from 'react-dom/client'
import '@fontsource-variable/fredoka'
import './styles.css'
import { loadKept } from './keep.js'

// the page reads the saved sign-in as it loads, so that comes first
loadKept().then(() => import('./App.jsx')).then(({ default: App }) => createRoot(document.getElementById('root')).render(<App />))

if ('serviceWorker' in navigator && import.meta.env.PROD && window.top === window) {
  navigator.serviceWorker.register('./sw.js').catch(() => {})
}
