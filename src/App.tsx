import { LangProvider } from '@/app/context/LangContext'
import AppRoutes from '@/app/routes'

export default function App() {
  return (
    <LangProvider>
      <AppRoutes />
    </LangProvider>
  )
}
