import { AlertTriangle, HelpCircle } from 'lucide-react'
import Modal from './Modal'
import Spinner from '../../components/ui/Spinner'

export default function ConfirmDialog({ open, onClose, onConfirm, title = 'Are you sure?', message, confirmText = 'Delete', loading = false, danger = true }) {
  const Icon = danger ? AlertTriangle : HelpCircle
  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button type="button" className="btn-ghost min-h-[44px]" onClick={onClose} disabled={loading}>Cancel</button>
          <button
            type="button"
            className={`${danger ? 'btn-danger' : 'btn-primary !rounded-xl !py-2'} min-h-[44px]`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && <Spinner size={16} />}
            {confirmText}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-4">
        <div className={`shrink-0 h-11 w-11 grid place-items-center rounded-xl ${danger ? 'bg-red-500/15 text-red-400' : 'bg-brand-500/15 text-brand-300'}`}>
          <Icon size={22} />
        </div>
        <div className="text-white/70 text-sm leading-relaxed pt-1">{message || 'This action cannot be undone.'}</div>
      </div>
    </Modal>
  )
}
