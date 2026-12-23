import { createContext, useContext, useState, useCallback } from 'react'
import { CheckCircle2, XCircle, X } from 'lucide-react'
import { clsx } from 'clsx'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const add = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, message, type }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), type === 'error' ? 6000 : 3500)
  }, [])

  const remove = useCallback((id) => setToasts(t => t.filter(x => x.id !== id)), [])

  return (
    <ToastContext.Provider value={add}>
      {children}
      <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 pointer-events-none">
        {toasts.map(toast => (
          <div
            key={toast.id}
            role={toast.type === 'error' ? 'alert' : 'status'}
            className={clsx(
              'flex items-center gap-2.5 pl-3.5 pr-2 py-2.5 rounded-lg text-[13px] font-medium pointer-events-auto animate-slide-up',
              'shadow-modal max-w-sm',
              toast.type === 'error' ? 'bg-red-600 text-white' : 'bg-slate-900 text-white'
            )}
          >
            {toast.type === 'error'
              ? <XCircle      className="h-4 w-4 flex-shrink-0 text-red-200" />
              : <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-brand-400" />
            }
            <span className="leading-snug">{toast.message}</span>
            <button
              onClick={() => remove(toast.id)}
              aria-label="Dismiss"
              className="ml-1 p-1 rounded-md opacity-60 hover:opacity-100 hover:bg-white/10 transition-all"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
