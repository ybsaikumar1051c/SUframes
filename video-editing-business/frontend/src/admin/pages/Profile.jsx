import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { KeyRound, LogOut, Save } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'
import adminApi from '../../services/adminApi'
import { getErrorMessage } from '../../services/api'
import { formatDateTime } from '../../services/format'
import Spinner from '../../components/ui/Spinner'
import PageHeader from '../components/PageHeader'
import Card from '../components/Card'
import MediaUpload from '../components/MediaUpload'
import { Input } from '../components/FormField'
import { StrengthMeter } from '../components/AuthBackground'

export default function Profile() {
  const { admin, setAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', avatar_url: '' })
  const [saving, setSaving] = useState(false)
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [pwErr, setPwErr] = useState({})
  const [changing, setChanging] = useState(false)

  useEffect(() => {
    if (admin) setForm({ name: admin.name || '', email: admin.email || '', phone: admin.phone || '', avatar_url: admin.avatar_url || '' })
  }, [admin])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const saveProfile = async (e) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) { toast.error('Please enter a valid email'); return }
    setSaving(true)
    try {
      const updated = await adminApi.updateProfile({
        name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), avatar_url: form.avatar_url || '',
      })
      setAdmin(updated)
      toast.success('Profile updated')
    } catch (err) { toast.error(getErrorMessage(err)) } finally { setSaving(false) }
  }

  const changePassword = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!pw.current) errs.current = 'Enter your current password'
    if (pw.next.length < 8) errs.next = 'Must be at least 8 characters'
    if (pw.next !== pw.confirm) errs.confirm = 'Passwords do not match'
    setPwErr(errs)
    if (Object.keys(errs).length) return
    setChanging(true)
    try {
      await adminApi.changePassword(pw.current, pw.next)
      toast.success('Password changed. Please sign in again.')
      await logout()
      navigate('/admin/login', { replace: true })
    } catch (err) { toast.error(getErrorMessage(err)) } finally { setChanging(false) }
  }

  const handleLogout = async () => {
    await logout()
    toast.success('Signed out')
    navigate('/admin/login', { replace: true })
  }

  return (
    <div>
      <PageHeader
        title="Profile"
        subtitle={admin?.last_login_at ? `Last login ${formatDateTime(admin.last_login_at)}` : 'Manage your admin account'}
        actions={<button type="button" className="btn-danger" onClick={handleLogout}><LogOut size={16} /> Logout</button>}
      />
      <div className="grid gap-4 lg:grid-cols-5">
        <motion.div className="lg:col-span-3" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card title="Account details">
            <form onSubmit={saveProfile} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
                <MediaUpload kind="image" label="Avatar" aspect="square" folder="avatars" value={form.avatar_url}
                  onChange={(r) => setForm((f) => ({ ...f, avatar_url: r?.url || '' }))} />
                <div className="space-y-4">
                  <Input label="Name" value={form.name} onChange={set('name')} autoComplete="name" />
                  <Input label="Email" type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
                  <Input label="Phone" type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" />
                </div>
              </div>
              <div className="flex justify-end">
                <button type="submit" className="btn-primary !rounded-xl" disabled={saving}>
                  {saving ? <Spinner size={16} className="!border-white/30 !border-t-white" /> : <Save size={16} />} Save changes
                </button>
              </div>
            </form>
          </Card>
        </motion.div>
        <motion.div className="lg:col-span-2" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
          <Card title="Change password">
            <form onSubmit={changePassword} className="space-y-4">
              <Input label="Current password" type="password" autoComplete="current-password" value={pw.current}
                onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))} error={pwErr.current} />
              <div>
                <Input label="New password" type="password" autoComplete="new-password" value={pw.next}
                  onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))} error={pwErr.next} />
                <StrengthMeter password={pw.next} />
              </div>
              <Input label="Confirm new password" type="password" autoComplete="new-password" value={pw.confirm}
                onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} error={pwErr.confirm} />
              <p className="text-xs text-white/45">You will be signed out on all devices after changing your password.</p>
              <button type="submit" className="btn-primary !rounded-xl w-full" disabled={changing}>
                {changing ? <Spinner size={16} className="!border-white/30 !border-t-white" /> : <KeyRound size={16} />} Update password
              </button>
            </form>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
