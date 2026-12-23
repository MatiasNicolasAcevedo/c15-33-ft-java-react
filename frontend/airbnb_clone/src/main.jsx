import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { ThemeProvider } from '@material-tailwind/react'
import { IS_DEMO } from './services/config'

const render = () => ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </React.StrictMode>,
)

if (IS_DEMO) {
  import('./demo/demoApi').then(({ installDemoApi }) => {
    installDemoApi()
    render()
  })
} else {
  render()
}
