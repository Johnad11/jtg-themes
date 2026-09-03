import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'

// Base routing setup with basename="/themes"
// If accessed via /themes subpath (e.g. Master JTG Portal reverse proxy or direct route), use '/themes'.
// Otherwise fallback to '' for root domain deployment.
const hasThemesPrefix = window.location.pathname.startsWith('/themes');
const basename = hasThemesPrefix ? '/themes' : '';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
