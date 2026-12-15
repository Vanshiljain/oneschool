import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/geist'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import App from './App'
import { StoreProvider, ThemeProvider, ToastProvider } from './lib/store'
import './style.css'

// Apply the saved colour theme before the first paint, so the page never flashes the default colours.
try { document.documentElement.dataset.palette = localStorage.getItem('schoolos:palette') || 'midnight' } catch { document.documentElement.dataset.palette = 'midnight' }

ReactDOM.createRoot(document.getElementById('app')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <StoreProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </StoreProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
