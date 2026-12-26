import { createRoot } from 'react-dom/client'
import App from './App'
import { PainelSalvamento } from './PainelSalvamento'
import './styles.css'
import './palco.css'

createRoot(document.getElementById('root')!).render(<><App /><PainelSalvamento /></>)
