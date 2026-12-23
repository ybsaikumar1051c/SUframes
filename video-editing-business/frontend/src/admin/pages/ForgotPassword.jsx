import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, ArrowLeft, MailCheck, Mail, Send } from 'lucide-react'
import adminApi from '../../services/adminApi'
import { getErrorMessage } from '../../services/api'
import Spinner from '../../components/ui/Spinner'
import AuthBackground, { AuthCard, FloatingInput, LogoMark } from '../components/AuthBackground'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [shake, setShake] = useState(0)

  useEffect(() => { document.title = 'Forgot Password · SU.FRAMES' }, [])

  const submit = async (e) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setError('Please enter a valid email address'); setShake((s) => s + 1); return }
    setLoading(true); setError('')
    try {
      await adminApi.forgotPassword(email.trim())
      setSent(true)
    } catch (err) {
      setError(getErrorMessage(err)); setShake((s) => s + 1)
    } finally { setLoading(false) }
  }

  return (
    <div className="relative min-h-[100dvh] flex flex-col items-center justify-center px-4 py-10">
      <AuthBackground />
      <AuthCard shakeKey={shake}>
        <LogoMark />
        <AnimatePresence mode="wait">
          {sent ? (
            <motion.div key="ok" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center mt-6">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.1 }}
                className="mx-auto h-14 w-14 grid place-items-center rounded-2xl bg-emerald-500/15 text-emerald-300">
                <MailCheck size={28} />
              </motion.div>
              <h1 className="mt-4 text-2xl font-bold">Check your inbox</h1>
              <p className="mt-2 text-sm text-white/60">If that email exists, a reset link has been sent. The link expires in 30 minutes.</p>
              <Link to="/admin/login" className="btn-primary !rounded-xl w-full mt-6">Back to sign in</Link>
            </motion.div>
          ) : (
            <motion.div key="form" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div className="text-center mt-5">
                <h1 className="text-2xl sm:text-3xl font-bold">Forgot password?</h1>
                <p className="mt-1.5 text-sm text-white/55">Enter your admin email and we&apos;ll send you a reset link.</p>
              </div>
              {error && (
                <div role="alert" className="mt-5 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm text-red-200">
                  <AlertCircle size={16} className="shrink-0" /> {error}
                </div>
              )}
              <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
                <FloatingInput id="email" type="email" icon={Mail} label="Email address" autoComplete="email" inputMode="email"
                  value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
                <button type="submit" disabled={loading} className="btn-primary w-full !rounded-xl h-12">
                  {loading ? <><Spinner size={18} className="!border-white/30 !border-t-white" /> Sending…</> : <><Send size={18} /> Send reset link</>}
                </button>
              </form>
              <div className="mt-4 text-center">
                <Link to="/admin/login" className="inline-flex items-center gap-2 text-sm text-brand-300 hover:text-brand-200 min-h-[44px] px-3">
                  <ArrowLeft size={16} /> Back to sign in
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </AuthCard>
      <Link to="/" className="mt-6 inline-flex items-center gap-2 text-sm text-white/55 hover:text-white min-h-[44px] px-3">
        <ArrowLeft size={16} /> Back to website
      </Link>
    </div>
  )
}
