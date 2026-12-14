import { lazy, Suspense } from 'react'
import { MotionConfig } from 'framer-motion'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Processing } from './components/ui'
import AppLayout from './layouts/AppLayout'
import Landing from './pages/Landing'

const page = (load) => {
  const Page = lazy(load)
  return <Suspense fallback={<Processing label="Loading" />}><Page /></Suspense>
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/app" element={<AppLayout />}>
            <Route index element={page(() => import('./pages/Dashboard'))} />
            <Route path="compressor" element={page(() => import('./pages/Compressor'))} />
            <Route path="analyzer" element={page(() => import('./pages/Analyzer'))} />
            <Route path="engine" element={page(() => import('./pages/Engine'))} />
            <Route path="gateway" element={page(() => import('./pages/Gateway'))} />
            <Route path="memory" element={page(() => import('./pages/Memory'))} />
            <Route path="benchmark" element={page(() => import('./pages/Benchmark'))} />
            <Route path="settings" element={page(() => import('./pages/Settings'))} />
          </Route>
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  )
}
