import { inject } from '@vercel/analytics'
inject()
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/taxToBook.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
