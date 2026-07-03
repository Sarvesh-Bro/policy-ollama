import { useState } from 'react'
import { Bell, CheckCircle2, AlertTriangle, Info, Zap, Trash2, CheckCheck } from 'lucide-react'
import { useAppStore } from '../store/appStore'

const DEFAULT_NOTIFS = [
  { id:1, type:'success', title:'Policy Generated', message:'Your Privacy Policy was generated successfully.', time:'Just now', read:false },
  { id:2, type:'info',    title:'Tip: Export Formats', message:'Did you know you can export as PDF, DOCX, HTML, or plain text?', time:'5 min ago', read:false },
  { id:3, type:'warning', title:'Ollama Update Available', message:'A newer version of Ollama may be available. Check your local installation.', time:'1 hour ago', read:true },
  { id:4, type:'success', title:'Section Complete', message:'Data Collection section was generated (3131 chars).', time:'Today', read:true },
]

const ICONS = {
  success: <CheckCircle2 size={16} className="text-emerald-400" />,
  warning: <AlertTriangle size={16} className="text-amber-400" />,
  info:    <Info size={16} className="text-blue-400" />,
  tip:     <Zap size={16} className="text-accent-400" />,
}

const BG = {
  success:'rgba(52,211,153,.06)',
  warning:'rgba(251,191,36,.06)',
  info:'rgba(79,142,247,.06)',
  tip:'rgba(240,120,16,.06)',
}

export default function NotificationsPage() {
  const [notifs, setNotifs] = useState(DEFAULT_NOTIFS)

  const markAllRead = () => setNotifs(n => n.map(x => ({ ...x, read:true })))
  const dismiss = (id) => setNotifs(n => n.filter(x => x.id !== id))
  const markRead = (id) => setNotifs(n => n.map(x => x.id === id ? { ...x, read:true } : x))
  const clearAll = () => setNotifs([])

  const unread = notifs.filter(n => !n.read).length

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100 flex items-center gap-3">
            <Bell size={22} className="text-slate-400" /> Notifications
            {unread > 0 && (
              <span style={{ background:'linear-gradient(135deg,#f07810,#d4620b)', color:'white', fontSize:'11px', fontWeight:700, padding:'2px 8px', borderRadius:'999px' }}>
                {unread}
              </span>
            )}
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">{notifs.length} notification{notifs.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          {unread > 0 && (
            <button onClick={markAllRead} className="btn-secondary text-xs flex items-center gap-1.5"><CheckCheck size={12} /> Mark all read</button>
          )}
          {notifs.length > 0 && (
            <button onClick={clearAll} className="btn-secondary text-xs flex items-center gap-1.5" style={{ color:'#f87171' }}><Trash2 size={12} /> Clear all</button>
          )}
        </div>
      </div>

      {notifs.length === 0 && (
        <div className="text-center py-24 text-slate-500">
          <Bell size={40} className="mx-auto mb-4 opacity-20" />
          <p className="font-semibold">All caught up!</p>
          <p className="text-sm mt-1">No notifications at the moment.</p>
        </div>
      )}

      <div className="space-y-3">
        {notifs.map(n => (
          <div key={n.id}
            onClick={() => markRead(n.id)}
            className="card px-5 py-4 cursor-pointer transition-all animate-slide-up"
            style={{ background: n.read ? 'transparent' : BG[n.type] || BG.info, opacity: n.read ? 0.7 : 1 }}
          >
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">{ICONS[n.type]}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-200 text-sm">{n.title}</p>
                  <span className="text-xs text-slate-600 flex-shrink-0">{n.time}</span>
                </div>
                <p className="text-slate-400 text-xs mt-1 leading-relaxed">{n.message}</p>
              </div>
              <button onClick={e => { e.stopPropagation(); dismiss(n.id) }}
                className="flex-shrink-0 p-1 rounded text-slate-600 hover:text-slate-400 transition-all">
                <Trash2 size={12} />
              </button>
            </div>
            {!n.read && (
              <div style={{ position:'absolute', right:'-1px', top:'50%', transform:'translateY(-50%)', width:'3px', height:'40%', borderRadius:'999px', background:'#f07810' }} />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
