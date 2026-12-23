import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Inbox, Sparkles, Hourglass, CheckCircle2, Layers, Film, Star, Wallet, AlertCircle, RefreshCw, ArrowRight, CalendarClock,
} from 'lucide-react'
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, BarChart, Bar,
} from 'recharts'
import adminApi from '../../services/adminApi'
import { formatDate, formatPrice, statusLabel } from '../../services/format'
import { Skeleton } from '../../components/ui/Spinner'
import useAdminData from '../hooks/useAdminData'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import Card from '../components/Card'
import EmptyState from '../components/EmptyState'

const STATUS_COLORS = {
  new: '#f0d68a', contacted: '#c9935a', quotation_sent: '#e8c99a', in_progress: '#fbbf24', pending: '#facc15',
  review: '#e4bf5f', revision: '#fb923c', completed: '#34d399', delivered: '#2dd4bf', cancelled: '#fb7185',
}
const tooltipStyle = {
  contentStyle: { background: 'rgba(17,17,28,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff', fontSize: 12 },
  labelStyle: { color: 'rgba(255,255,255,0.6)' },
  itemStyle: { color: '#fff' },
  cursor: { fill: 'rgba(212,165,60,0.08)', stroke: 'rgba(212,165,60,0.4)' },
}
const axis = { stroke: 'rgba(255,255,255,0.35)', fontSize: 11, tickLine: false, axisLine: false }

const monthLabel = (m) => {
  const [y, mo] = String(m).split('-').map(Number)
  if (!y || !mo) return m
  return new Date(y, mo - 1, 1).toLocaleDateString('en-IN', { month: 'short' })
}

function ChartSkeleton() { return <Skeleton className="h-[260px] w-full" /> }

export default function Dashboard() {
  const { data, loading, reload } = useAdminData(() => adminApi.dashboard(), [])
  const d = data || {}
  const cur = d.currency || 'INR'

  const stats = [
    { icon: Inbox, label: 'Total Enquiries', value: d.total_enquiries ?? 0, color: 'violet' },
    { icon: Sparkles, label: 'New Enquiries', value: d.new_enquiries ?? 0, color: 'blue' },
    { icon: Hourglass, label: 'Pending Orders', value: d.pending_orders ?? 0, color: 'amber' },
    { icon: CheckCircle2, label: 'Completed Orders', value: d.completed_orders ?? 0, color: 'emerald' },
    { icon: Layers, label: 'Total Services', value: d.total_services ?? 0, color: 'cyan' },
    { icon: Film, label: 'Portfolio Videos', value: d.total_portfolio_videos ?? 0, color: 'violet' },
    { icon: Star, label: 'Reviews', value: d.total_testimonials ?? 0, color: 'amber' },
    { icon: Wallet, label: 'Revenue', value: Number(d.total_revenue) || 0, color: 'emerald', format: (v) => formatPrice(Math.round(v), cur) },
    { icon: AlertCircle, label: 'Outstanding', value: Number(d.outstanding_amount) || 0, color: 'rose', format: (v) => formatPrice(Math.round(v), cur) },
  ]

  const months = (d.enquiries_by_month || []).map((r) => ({ ...r, label: monthLabel(r.month), count: Number(r.count) || 0 }))
  const byStatus = (d.enquiries_by_status || []).filter((r) => Number(r.count) > 0).map((r) => ({ ...r, name: statusLabel(r.status), count: Number(r.count) }))
  const orders = (d.orders_by_status || []).map((r) => ({ ...r, name: statusLabel(r.status), count: Number(r.count) || 0 }))
  const totalByStatus = byStatus.reduce((s, r) => s + r.count, 0)

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of enquiries, orders and studio performance"
        actions={
          <button type="button" className="btn-secondary !rounded-xl !px-4" onClick={() => reload()} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4 [&>*]:min-w-0">
        {loading && !data
          ? Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-[104px]" />)
          : stats.map((s, i) => (
            <div key={s.label} className={i === stats.length - 1 ? 'col-span-2 lg:col-span-1' : ''}>
              <StatCard {...s} delay={i * 0.05} />
            </div>
          ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3 [&>*]:min-w-0">
        <Card title="Enquiries (last 6 months)" className="lg:col-span-2">
          {loading && !data ? <ChartSkeleton /> : (
            <div className="h-[260px] -ml-3">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={months} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="encGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#d4a53c" stopOpacity={0.55} />
                      <stop offset="100%" stopColor="#b8862a" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="encStroke" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#e4bf5f" /><stop offset="100%" stopColor="#f0d68a" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="label" {...axis} />
                  <YAxis allowDecimals={false} width={36} {...axis} />
                  <Tooltip {...tooltipStyle} />
                  <Area type="monotone" dataKey="count" name="Enquiries" stroke="url(#encStroke)" strokeWidth={3} fill="url(#encGrad)"
                    animationDuration={1200} dot={{ r: 3, fill: '#e4bf5f', strokeWidth: 0 }} activeDot={{ r: 6 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Enquiries by status">
          {loading && !data ? <ChartSkeleton /> : byStatus.length === 0 ? (
            <EmptyState icon={Inbox} title="No enquiries yet" />
          ) : (
            <div>
              <div className="relative h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={byStatus} dataKey="count" nameKey="name" innerRadius="62%" outerRadius="90%" paddingAngle={3}
                      stroke="none" animationDuration={1100} cornerRadius={6}>
                      {byStatus.map((r) => <Cell key={r.status} fill={STATUS_COLORS[r.status] || '#d4a53c'} />)}
                    </Pie>
                    <Tooltip {...tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                  <div><p className="text-2xl font-bold font-display">{totalByStatus}</p><p className="text-xs text-white/45">total</p></div>
                </div>
              </div>
              <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                {byStatus.map((r) => (
                  <li key={r.status} className="flex items-center gap-2 min-w-0">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: STATUS_COLORS[r.status] }} />
                    <span className="truncate text-white/65">{r.name}</span>
                    <span className="ml-auto tabular-nums text-white/85">{r.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3 [&>*]:min-w-0">
        <Card title="Orders by status">
          {loading && !data ? <ChartSkeleton /> : (
            <div className="h-[260px] -ml-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={orders} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="name" {...axis} interval={0} angle={-30} textAnchor="end" height={50} />
                  <YAxis allowDecimals={false} width={36} {...axis} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="count" name="Orders" radius={[8, 8, 0, 0]} animationDuration={1100}>
                    {orders.map((r) => <Cell key={r.status} fill={STATUS_COLORS[r.status] || '#d4a53c'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Recent enquiries" className="lg:col-span-2"
          actions={<Link to="/admin/enquiries" className="btn-ghost text-sm min-h-[44px] text-brand-300">View all <ArrowRight size={14} /></Link>}>
          {loading && !data ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : !(d.recent_enquiries || []).length ? (
            <EmptyState icon={Inbox} title="No enquiries yet" message="New customer requests will appear here." />
          ) : (
            <ul className="divide-y divide-white/5">
              {d.recent_enquiries.map((e, i) => (
                <motion.li key={e.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
                  <Link to={`/admin/enquiries?id=${e.id}`}
                    className="flex items-center gap-3 py-3 px-2 -mx-2 rounded-xl hover:bg-white/[0.03] min-h-[56px]">
                    <span className="h-10 w-10 shrink-0 rounded-full bg-white/5 grid place-items-center text-sm font-semibold text-brand-300">
                      {(e.name || '?').slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{e.name}</p>
                      <p className="text-xs text-white/45 truncate">{e.service_name || 'General enquiry'} · {formatDate(e.created_at)}</p>
                    </div>
                    <StatusBadge status={e.status} />
                  </Link>
                </motion.li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Upcoming deadlines" className="mt-4"
        actions={<Link to="/admin/orders" className="btn-ghost text-sm min-h-[44px] text-brand-300">All orders <ArrowRight size={14} /></Link>}>
        {loading && !data ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
        ) : !(d.upcoming_deadlines || []).length ? (
          <EmptyState icon={CalendarClock} title="No upcoming deadlines" message="Orders with deadlines will show here." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {d.upcoming_deadlines.map((o, i) => {
              const days = o.deadline ? Math.ceil((new Date(o.deadline) - new Date()) / 86400000) : null
              const urgent = days !== null && days <= 2
              return (
                <motion.div key={o.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
                  <Link to={`/admin/orders?id=${o.id}`}
                    className={`block rounded-xl border p-4 h-full hover:bg-white/[0.04] transition ${urgent ? 'border-rose-500/30 bg-rose-500/5' : 'border-white/10 bg-white/[0.02]'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium truncate">{o.customer_name}</p>
                      <StatusBadge status={o.status} />
                    </div>
                    <p className="mt-1 text-xs text-white/45 truncate">{o.service_name || '—'}</p>
                    <p className={`mt-3 inline-flex items-center gap-1.5 text-xs ${urgent ? 'text-rose-300' : 'text-white/65'}`}>
                      <CalendarClock size={14} /> {formatDate(o.deadline)}
                      {days !== null && <span>· {days < 0 ? `${-days}d overdue` : days === 0 ? 'today' : `in ${days}d`}</span>}
                    </p>
                  </Link>
                </motion.div>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}
