import { Game } from './components/Game'
import { LocaleProvider } from './hooks/useLocale'
import './App.css'

function App() {
  return (
    <LocaleProvider>
      <Game />
    </LocaleProvider>
  )
}

export default App
