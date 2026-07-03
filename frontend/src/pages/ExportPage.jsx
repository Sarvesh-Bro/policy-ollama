import { useState } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { ArrowLeft, FileText, FileCode, Globe, Download, CheckCircle2, Loader2, AlertTriangle } from 'lucide-react'
import { exportPolicy } from '../services/api'

const FORMATS = [
  {
    id:    'pdf',
    label: 'PDF Document',
    desc:  'Final, print-ready version. Fixed layout.',
    icon:  FileText,
    color: 'text-red-400',
    bg:    'from-red-500/10 to-red-600/5',
    border:'border-red-500/30',
  },
  {
    id:    'docx',
    label: 'Word Document',
    desc:  'Editable .docx. Compatible with Microsoft Word & Google Docs.',
    icon:  FileText,
    color: 'text-blue-400',
    bg:    'from-blue-500/10 to-blue-600/5',
    border:'border-blue-500/30',
  },
  {
    id:    'html',
    label: 'HTML File',
    desc:  'Ready to embed on your website. Clean, styled HTML.',
    icon:  Globe,
    color: 'text-emerald-400',
    bg:    'from-emerald-500/10 to-emerald-600/5',
    border:'border-emerald-500/30',
  },
  {
    id:    'txt',
    label: 'Plain Text',
    desc:  'Simple .txt file. Paste anywhere.',
    icon:  FileCode,
    color: 'text-slate-400',
    bg:    'from-slate-500/10 to-slate-600/5',
    border:'border-slate-500/30',
  },
]

export default function ExportPage() {
  const { projectName, policyType } = useParams()
  const navigate    = useNavigate()
  const location    = useLocation()
  const queryFormat = new URLSearchParams(location.search).get('format') || 'pdf'
  const [selected,  setSelected]  = useState(queryFormat)
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState(null)
  const [done,      setDone]      = useState(false)

  const handleExport = async () => {
    setLoading(true)
    setError(null)
    try {
      await exportPolicy(projectName, policyType, selected)
      setDone(true)
      setTimeout(() => setDone(false), 3000)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 animate-fade-in">
      <button onClick={() => navigate(-1)} className="btn-ghost flex items-center gap-2 text-sm mb-6 -ml-1">
        <ArrowLeft size={15} /> Back
      </button>

      <div className="mb-8">
        <div className="text-xs font-bold text-accent-400 uppercase tracking-widest mb-1">Export Policy</div>
        <h1 className="text-2xl font-extrabold text-slate-100">{projectName?.replace(/_/g, ' ')}</h1>
        <p className="text-slate-400 text-sm mt-1">Choose your preferred export format.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-8">
        {FORMATS.map(fmt => {
          const Icon = fmt.icon
          return (
            <div
              key={fmt.id}
              onClick={() => setSelected(fmt.id)}
              className={`
                relative p-5 rounded-2xl border cursor-pointer bg-gradient-to-br ${fmt.bg} ${fmt.border}
                transition-all duration-200 hover:scale-[1.02]
                ${selected === fmt.id ? 'ring-2 ring-accent-500/50' : ''}
              `}
            >
              {selected === fmt.id && (
                <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-accent-500 flex items-center justify-center">
                  <CheckCircle2 size={12} className="text-white" />
                </div>
              )}
              <Icon size={24} className={`${fmt.color} mb-3`} />
              <div className="font-bold text-slate-100 text-sm mb-1">{fmt.label}</div>
              <div className="text-xs text-slate-500">{fmt.desc}</div>
            </div>
          )
        })}
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-xl px-4 py-3 mb-4">
          <AlertTriangle size={14} /> {error}
        </div>
      )}

      <button
        onClick={handleExport}
        disabled={loading}
        className="btn-primary w-full flex items-center justify-center gap-2 text-sm py-3"
      >
        {loading  ? <><Loader2 size={15} className="animate-spin" /> Generating...</> :
         done     ? <><CheckCircle2 size={15} /> Downloaded!</> :
         <><Download size={15} /> Download {FORMATS.find(f=>f.id===selected)?.label}</>}
      </button>
    </div>
  )
}