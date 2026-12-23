import { useState } from 'react'
import { AlertTriangle, Trash2 } from 'lucide-react'
import { Button } from './Button'

// Closes only through its buttons — clicking the dimmed backdrop does nothing.
export function ConfirmModal({ title, message, confirmLabel = 'Confirm', danger = false, onConfirm, onCancel }) {
  const [loading, setLoading] = useState(false)

  async function handleConfirm() {
    setLoading(true)
    try {
      await onConfirm()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 animate-fade-in">
      <div role="alertdialog" aria-modal="true" aria-label={title} className="bg-white rounded-xl shadow-modal w-full max-w-sm animate-scale-in">
        <div className="p-6">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-4 ${danger ? 'bg-red-50' : 'bg-amber-50'}`}>
            {danger
              ? <Trash2 className="h-[18px] w-[18px] text-red-600" />
              : <AlertTriangle className="h-[18px] w-[18px] text-amber-600" />
            }
          </div>
          <h3 className="text-[15px] font-semibold text-slate-900">{title}</h3>
          {message && (
            <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">{message}</p>
          )}
        </div>
        <div className="px-6 pb-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={loading}>Cancel</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={handleConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
