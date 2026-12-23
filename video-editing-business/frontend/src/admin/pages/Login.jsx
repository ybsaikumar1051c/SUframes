import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, Clock } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../services/api'
import Spinner from '../../components/ui/Spinner'
import AuthBackground, { AuthCard, FloatingInput, LogoMark } from '../components/AuthBackground'

const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 24 } } }
const list = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.3 } } }

export default function Login() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const expired = params.get('expired') === '1'
  const from = location.state?.from && location.state.from !== '/admin/login' ? location.state.from : '/admin/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [shake, setShake] = useState(0)

  useEffect(() => { document.title = 'Admin Login · SU.FRAMES' }, [])

  if (isAuthenticated) return <Navigate to={from} replace />

  const submit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) { setError('Please enter your email and password'); setShake((s) => s + 1); return }
    setLoading(true); setError('')
    try {
      const res = await login(email.trim(), password)
      toast.success(`Welcome back${res?.admin?.name ? `, ${res.admin.name.split(' ')[0]}` : ''}!`)
      navigate(from, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password'))
      setShake((s) => s + 1)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-[100dvh] flex flex-col items-center justify-center px-4 py-10">
      <AuthBackground />
      <AuthCard shakeKey={shake}>
        <motion.div variants={list} initial="hidden" animate="show">
          <LogoMark />
          <motion.div variants={item} className="text-center mt-5">
            <h1 className="text-2xl sm:text-3xl font-bold">Welcome back</h1>
            <p className="mt-1.5 text-sm text-white/55">Sign in to the <span className="text-gradient font-semibold">SU.FRAMES</span> studio dashboard</p>
          </motion.div>

          <AnimatePresence>
            {expired && !error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-5 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-200">
                  <Clock size={16} className="shrink-0" /> Session expired, please sign in again
                </div>
              </motion.div>
            )}
            {error && (
              <motion.div
                key={error}
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
                role="alert"
              >
                <div className="mt-5 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm text-red-200">
                  <AlertCircle size={16} className="shrink-0" /> {error}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <motion.div variants={item}>
              <FloatingInput
                id="email" type="email" icon={Mail} label="Email address" autoComplete="email" inputMode="email"
                value={email} onChange={(e) => setEmail(e.target.value)} error={error && !email ? error : ''} autoFocus
              />
            </motion.div>
            <motion.div variants={item}>
              <FloatingInput
                id="password" type={show ? 'text' : 'password'} icon={Lock} label="Password" autoComplete="current-password"
                value={password} onChange={(e) => setPassword(e.target.value)}
                trailing={
                  <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}
                    className="h-11 w-11 grid place-items-center rounded-xl text-white/50 hover:text-white hover:bg-white/5 transition">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span key={show ? 'h' : 's'} initial={{ opacity: 0, rotate: -45 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: 45 }}>
                        {show ? <EyeOff size={18} /> : <Eye size={18} />}
                      </motion.span>
                    </AnimatePresence>
                  </button>
                }
              />
            </motion.div>
            <motion.div variants={item} className="flex justify-end">
              <Link to="/admin/forgot-password" className="text-sm text-brand-300 hover:text-brand-200 py-2 min-h-[44px] inline-flex items-center">
                Forgot password?
              </Link>
            </motion.div>
            <motion.div variants={item}>
              <motion.button
                type="submit" disabled={loading}
                whileTap={{ scale: 0.98 }}
                className="btn-primary w-full !rounded-xl h-12 group relative overflow-hidden"
              >
                <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                <AnimatePresence mode="wait" initial={false}>
                  {loading ? (
                    <motion.span key="l" className="inline-flex items-center gap-2" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                      <Spinner size={18} className="!border-white/30 !border-t-white" /> Signing in…
                    </motion.span>
                  ) : (
                    <motion.span key="s" className="inline-flex items-center gap-2" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                      Sign in <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            </motion.div>
          </form>
        </motion.div>
      </AuthCard>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }} className="mt-6">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-white/55 hover:text-white min-h-[44px] px-3">
          <ArrowLeft size={16} /> Back to website
        </Link>
      </motion.div>
    </div>
  )
}
