import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../fonts'
import '../styles/tokens.css'
import '../styles/base.css'
import { SecretsPage } from '../pages/SecretsPage'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SecretsPage />
  </StrictMode>,
)
