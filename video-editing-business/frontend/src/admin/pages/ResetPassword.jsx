import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Lock } from 'lucide-react'
import adminApi from '../../services/adminApi'
import { getErrorMessage } from '../../services/api'
import Spinner from '../../components/ui/Spinner'
import AuthBackground, { AuthCard, FloatingInput, LogoMark, StrengthMeter } from '../components/AuthBackground'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState(token ? '' : 'This reset link is invalid or missing a token.')
  const [shake, setShake] = useState(0)

  useEffect(() => { document.title = 'Reset Password · SU.FRAMES' }, [])

  const fail = (m) => { setError(m); setShake((s) => s + 1) }
  const submit = async (e) => {
    e.preventDefault()
    if (!token) return fail('This reset link is invalid or missing a token.')
    if (password.length < 8) return fail('Password must be at least 8 characters')
    if (password !== confirm) return fail('Passwords do not match')
    setLoading(true); setError('')
    try {
      await adminApi.resetPassword(token, password)
      setDone(true)
    } catch (err) { fail(getErrorMessage(err)) } finally { setLoading(false) }
    return undefined
  }

  const eye = (
    <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}
      className="h-11 w-11 grid place-items-center rounded-xl text-white/50 hover:text-white hover:bg-white/5 transition">
      {show ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  )

  return (
    <div className="relative min-h-[100dvh] flex flex-col items-center justify-center px-4 py-10">
      <AuthBackground />
      <AuthCard shakeKey={shake}>
        <LogoMark />
        <AnimatePresence mode="wait">
          {done ? (
            <motion.div key="ok" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center mt-6">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.1 }}
                className="mx-auto h-14 w-14 grid place-items-center rounded-2xl bg-emerald-500/15 text-emerald-300">
                <CheckCircle2 size={28} />
              </motion.div>
              <h1 className="mt-4 text-2xl font-bold">Password updated</h1>
              <p className="mt-2 text-sm text-white/60">Your password has been reset. You can now sign in with your new password.</p>
              <Link to="/admin/login" className="btn-primary !rounded-xl w-full mt-6">Go to sign in</Link>
            </motion.div>
          ) : (
            <motion.div key="form" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div className="text-center mt-5">
                <h1 className="text-2xl sm:text-3xl font-bold">Set a new password</h1>
                <p className="mt-1.5 text-sm text-white/55">Choose a strong password with at least 8 characters.</p>
              </div>
              {error && (
                <div role="alert" className="mt-5 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm text-red-200">
                  <AlertCircle size={16} className="shrink-0" /> {error}
                </div>
              )}
              <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
                <div>
                  <FloatingInput id="new-password" type={show ? 'text' : 'password'} icon={Lock} label="New password" autoComplete="new-password"
                    value={password} onChange={(e) => setPassword(e.target.value)} trailing={eye} />
                  <StrengthMeter password={password} />
                </div>
                <FloatingInput id="confirm-password" type={show ? 'text' : 'password'} icon={KeyRound} label="Confirm password" autoComplete="new-password"
                  value={confirm} onChange={(e) => setConfirm(e.target.value)} error={confirm && confirm !== password ? 'mismatch' : ''} />
                {confirm && confirm !== password && <p className="text-xs text-red-400 -mt-2">Passwords do not match</p>}
                <button type="submit" disabled={loading || !token} className="btn-primary w-full !rounded-xl h-12">
                  {loading ? <><Spinner size={18} className="!border-white/30 !border-t-white" /> Updating…</> : 'Reset password'}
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
    </div>
  )
}
