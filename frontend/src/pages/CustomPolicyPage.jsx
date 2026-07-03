import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, ArrowRight, Sparkles, Loader2, AlertCircle } from 'lucide-react'
import { createProject, saveMCQAnswers } from '../services/api'
import { useAppStore } from '../store/appStore'

const TONE_OPTIONS = [
  { value:'formal',       label:'Formal Legal',   desc:'Professional legal tone' },
  { value:'simplified',   label:'Plain English',  desc:'Easy to understand' },
  { value:'strict_legal', label:'Strict Legal',   desc:'Maximum legal precision' },
]
const LENGTH_OPTIONS = [
  { value:'short',    label:'Concise',       desc:'2–3 paragraphs per section' },
  { value:'medium',   label:'Standard',      desc:'3–5 paragraphs per section' },
  { value:'detailed', label:'Comprehensive', desc:'5–8 paragraphs per section' },
]

const DEFAULT_SECTIONS = ['Introduction', 'Scope', 'Policy Details', 'Responsibilities', 'Compliance', 'Contact Information']

export default function CustomPolicyPage() {
  const navigate = useNavigate()
  const setWorkflow = useAppStore(s => s.setWorkflow)
  const setAnswersStore = useAppStore(s => s.setAnswers)
  const setTone = useAppStore(s => s.setTone)
  const setLength = useAppStore(s => s.setLength)

  const [step, setStep] = useState(0)
  const [setup, setSetup] = useState({ project_name:'', company_name:'', policy_title:'', policy_purpose:'' })
  const [sections, setSections] = useState(DEFAULT_SECTIONS)
  const [newSection, setNewSection] = useState('')
  const [tone, setToneLocal] = useState('formal')
  const [length, setLengthLocal] = useState('medium')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const addSection = () => {
    const s = newSection.trim()
    if (s && !sections.includes(s)) { setSections(p => [...p, s]); setNewSection('') }
  }
  const removeSection = (i) => setSections(p => p.filter((_, idx) => idx !== i))
  const moveSection = (i, dir) => {
    const arr = [...sections]
    const j = i + dir
    if (j < 0 || j >= arr.length) return
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
    setSections(arr)
  }

  const canStep0 = setup.project_name.trim() && setup.company_name.trim() && setup.policy_title.trim()
  const canStep1 = sections.length >= 2

  const handleGenerate = async () => {
    setLoading(true)
    setError(null)
    try {
      const projectName = setup.project_name.trim().replace(/\s+/g,'_')
      const answers = {
        company_name: setup.company_name.trim(),
        policy_title: setup.policy_title.trim(),
        policy_purpose: setup.policy_purpose.trim(),
        custom_sections: sections,
      }

      await createProject({ project_name:projectName, policy_type:'custom', company_name:setup.company_name.trim(), tone, length })
      await saveMCQAnswers({ project_name:projectName, policy_type:'custom', answers })

      setWorkflow(projectName, 'custom')
      setAnswersStore(answers)
      setTone(tone)
      setLength(length)

      navigate(`/generate/${projectName}/custom`)
    } catch(e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 animate-fade-in">
      <button onClick={() => navigate('/')} className="btn-ghost flex items-center gap-2 text-sm mb-6 -ml-1">
        <ArrowLeft size={15} /> Back to Templates
      </button>

      <div className="mb-8">
        <div className="text-xs font-bold text-accent-400 uppercase tracking-widest mb-1 flex items-center gap-2">
          <Sparkles size={12} /> Custom Policy
        </div>
        <h1 className="text-2xl font-extrabold text-slate-100">Build Your Own Policy</h1>
        <p className="text-slate-400 text-sm mt-1">Define your policy type, sections, and style — AI generates each section.</p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-8">
        {['Setup', 'Sections', 'Style'].map((label, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className={`flex items-center gap-2 text-xs font-semibold transition-all ${i <= step ? 'text-accent-400' : 'text-slate-600'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border ${
                i < step ? 'bg-accent-500 border-accent-500 text-white' :
                i === step ? 'border-accent-500 text-accent-400' : 'border-navy-600 text-slate-600'
              }`}>{i + 1}</div>
              {label}
            </div>
            {i < 2 && <div className={`w-8 h-px ${i < step ? 'bg-accent-500' : 'bg-navy-700'}`} />}
          </div>
        ))}
      </div>

      <div className="animate-slide-up" key={step}>
        {/* Step 0: Setup */}
        {step === 0 && (
          <div className="space-y-5">
            <h2 className="font-bold text-slate-200">Policy Details</h2>
            <div>
              <label className="label-text">Project Name</label>
              <input className="input-field" placeholder="e.g. Acme Custom Data Policy 2024"
                value={setup.project_name} onChange={e => setSetup(p=>({...p,project_name:e.target.value}))} />
            </div>
            <div>
              <label className="label-text">Company / Organization Name</label>
              <input className="input-field" placeholder="e.g. Acme Technologies Inc."
                value={setup.company_name} onChange={e => setSetup(p=>({...p,company_name:e.target.value}))} />
            </div>
            <div>
              <label className="label-text">Policy Title <span className="text-accent-400">*</span></label>
              <input className="input-field" placeholder="e.g. Employee Data Handling Policy"
                value={setup.policy_title} onChange={e => setSetup(p=>({...p,policy_title:e.target.value}))} />
            </div>
            <div>
              <label className="label-text">Policy Purpose <span className="text-slate-500 text-xs">(optional — helps the AI)</span></label>
              <textarea className="input-field" rows={3} placeholder="Briefly describe what this policy covers and why..."
                value={setup.policy_purpose} onChange={e => setSetup(p=>({...p,policy_purpose:e.target.value}))} />
            </div>
          </div>
        )}

        {/* Step 1: Sections */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-bold text-slate-200 mb-1">Define Sections</h2>
              <p className="text-slate-500 text-xs">Drag to reorder. The AI will generate each section in this order.</p>
            </div>
            <div className="space-y-2">
              {sections.map((s, i) => (
                <div key={i} className="card flex items-center gap-3 px-4 py-3 animate-slide-up">
                  <span className="w-5 h-5 rounded bg-accent-500/20 text-accent-400 text-xs font-bold flex items-center justify-center flex-shrink-0">{i+1}</span>
                  <span className="flex-1 text-sm text-slate-200 font-medium">{s}</span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => moveSection(i,-1)} disabled={i===0} className="p-1 text-slate-600 hover:text-slate-400 disabled:opacity-20 text-xs">▲</button>
                    <button onClick={() => moveSection(i,1)} disabled={i===sections.length-1} className="p-1 text-slate-600 hover:text-slate-400 disabled:opacity-20 text-xs">▼</button>
                    <button onClick={() => removeSection(i)} className="p-1 text-slate-600 hover:text-red-400 ml-1"><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input className="input-field flex-1" placeholder="Add a section name..." value={newSection}
                onChange={e => setNewSection(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addSection()} />
              <button onClick={addSection} className="btn-secondary flex items-center gap-1.5 text-sm flex-shrink-0"><Plus size={14} /> Add</button>
            </div>
            {sections.length < 2 && <p className="text-amber-400 text-xs">Add at least 2 sections to continue.</p>}
          </div>
        )}

        {/* Step 2: Style */}
        {step === 2 && (
          <div className="space-y-8">
            <h2 className="font-bold text-slate-200">Style & Length</h2>
            <div className="space-y-3">
              <label className="label-text">Writing Tone</label>
              <div className="grid grid-cols-3 gap-3">
                {TONE_OPTIONS.map(opt => (
                  <OptionCard key={opt.value} option={opt} selected={tone===opt.value} onSelect={() => setToneLocal(opt.value)} />
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <label className="label-text">Document Length</label>
              <div className="grid grid-cols-3 gap-3">
                {LENGTH_OPTIONS.map(opt => (
                  <OptionCard key={opt.value} option={opt} selected={length===opt.value} onSelect={() => setLengthLocal(opt.value)} />
                ))}
              </div>
            </div>
            <div className="card p-4 bg-navy-900/40">
              <p className="text-xs text-slate-500 font-semibold mb-2">Your custom policy will include:</p>
              <div className="flex flex-wrap gap-2">
                {sections.map((s,i) => (
                  <span key={i} className="px-2.5 py-1 bg-accent-500/10 border border-accent-500/25 rounded-lg text-xs text-accent-400 font-medium">{s}</span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-5 flex items-center gap-2 text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-xl px-4 py-3">
          <AlertCircle size={15} /> {error}
        </div>
      )}

      <div className="flex justify-between mt-10 pt-6 border-t border-navy-700/40">
        <button onClick={() => step > 0 ? setStep(s=>s-1) : navigate('/')} className="btn-secondary flex items-center gap-2 text-sm">
          <ArrowLeft size={14} /> {step === 0 ? 'Cancel' : 'Back'}
        </button>
        {step < 2 ? (
          <button onClick={() => setStep(s=>s+1)} disabled={step===0 ? !canStep0 : !canStep1} className="btn-primary flex items-center gap-2 text-sm">
            Continue <ArrowRight size={14} />
          </button>
        ) : (
          <button onClick={handleGenerate} disabled={loading} className="btn-primary flex items-center gap-2 text-sm min-w-[150px] justify-center">
            {loading ? <><Loader2 size={14} className="animate-spin" /> Creating...</> : <><Sparkles size={14} /> Generate Policy</>}
          </button>
        )}
      </div>
    </div>
  )
}

function OptionCard({ option, selected, onSelect }) {
  return (
    <button type="button" onClick={onSelect} style={{
      display:'flex', flexDirection:'column', alignItems:'flex-start', gap:'4px',
      padding:'12px 14px', borderRadius:'12px', width:'100%', textAlign:'left', cursor:'pointer', transition:'all .15s ease',
      border: selected ? '1px solid rgba(240,120,16,0.6)' : '1px solid rgba(46,84,144,0.4)',
      background: selected ? 'rgba(240,120,16,0.1)' : 'rgba(13,30,58,0.5)',
    }}>
      <span style={{ fontSize:'13px', fontWeight:'600', color: selected ? '#f5c050' : '#cbd5e1', lineHeight:'1.2' }}>{option.label}</span>
      <span style={{ fontSize:'11px', color: selected ? 'rgba(245,192,80,0.7)' : '#64748b', lineHeight:'1.3' }}>{option.desc}</span>
    </button>
  )
}
