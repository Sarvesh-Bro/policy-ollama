import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { 
  ArrowLeft, ArrowRight, Check, Loader2, AlertCircle, RefreshCw,
  Building2, Globe, Sparkles, Scale, BookOpen, Shield,
  AlignLeft, AlignCenter, AlignJustify, ChevronDown, Mail, FileText
} from 'lucide-react'
import { getMCQQuestions, createProject, saveMCQAnswers, deleteProject } from '../services/api'
import { useAppStore } from '../store/appStore'

const POLICY_LABELS = {
  privacy: 'Privacy Policy',
  terms:   'Terms & Conditions',
  cookie:  'Cookie Policy',
  gdpr:    'GDPR Compliance Notice',
  ccpa:    'CCPA Privacy Notice',
  eula:    'EULA Agreement',
}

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

const FORMAT_OPTIONS = [
  { value:'pdf',  label:'PDF Document',   desc:'Print-ready, fixed layout',             color:'#f87171' },
  { value:'docx', label:'Word Document',  desc:'Editable .docx for Word / Google Docs', color:'#60a5fa' },
  { value:'html', label:'HTML File',      desc:'Web-ready, embed on your website',       color:'#34d399' },
  { value:'txt',  label:'Plain Text',     desc:'Simple .txt, paste anywhere',           color:'#94a3b8' },
]

export default function NewPolicy() {
  const { policyType }   = useParams()
  const navigate         = useNavigate()
  const setWorkflow      = useAppStore(s => s.setWorkflow)
  const setAnswersStore  = useAppStore(s => s.setAnswers)
  const setTone          = useAppStore(s => s.setTone)
  const setLength        = useAppStore(s => s.setLength)

  const [step, setStep]           = useState(0)
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers]     = useState({})
  const [setup, setSetup]         = useState({ project_name: '', company_name: '' })
  const [tone, setToneLocal]      = useState('formal')
  const [length, setLengthLocal]  = useState('medium')
  const [outputFormat, setOutputFormat] = useState('pdf')
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState(null)
  const [conflictProject, setConflictProject] = useState(null) // name that already exists

  useEffect(() => {
    getMCQQuestions(policyType)
      .then(d => setQuestions(d.questions || []))
      .catch(() => setError('Could not load questions'))
  }, [policyType])

  const visibleQuestions = questions.filter(q => {
    // Hide company name since it's already captured in Step 0
    if (q.key === 'company_name') return false
    const dep = q.depends_on
    if (!dep) return true
    return answers[dep.key] === dep.value || String(answers[dep.key]) === String(dep.value)
  })

  const handleAnswer = (key, value) => setAnswers(prev => ({ ...prev, [key]: value }))

  const handleToggleMulti = (key, option) => {
    const current = answers[key] || []
    const updated  = current.includes(option)
      ? current.filter(v => v !== option)
      : [...current, option]
    setAnswers(prev => ({ ...prev, [key]: updated }))
  }

  const canProceedSetup = setup.project_name.trim() && setup.company_name.trim()

  const requiredVisible = visibleQuestions.filter(q => q.required)
  const canProceedMCQ   = requiredVisible.every(q => {
    const v = answers[q.key]
    if (q.type === 'boolean') return v !== undefined && v !== null && v !== ''
    if (q.type === 'multi_select') return Array.isArray(v) && v.length > 0
    return v !== undefined && String(v).trim() !== ''
  })

  const doGenerate = async (forceOverwrite = false) => {
    setLoading(true)
    setError(null)
    setConflictProject(null)
    const projectName = setup.project_name.trim().replace(/\s+/g, '_')
    const allAnswers  = { ...answers, company_name: setup.company_name.trim() }

    try {
      // If overwriting, delete old project first
      if (forceOverwrite) {
        await deleteProject(projectName)
      }

      await createProject({
        project_name: projectName,
        policy_type:  policyType,
        company_name: setup.company_name.trim(),
        tone, length,
      })

      await saveMCQAnswers({
        project_name: projectName,
        policy_type:  policyType,
        answers:      allAnswers,
      })

      setWorkflow(projectName, policyType)
      setAnswersStore(allAnswers)
      setTone(tone)
      setLength(length)

      navigate(`/generate/${projectName}/${policyType}?format=${outputFormat}`)
    } catch (e) {
      if (e.message && (e.message.includes('already exists') || e.message.includes('409'))) {
        setConflictProject(projectName)
        setError(null)
      } else {
        setError(e.message)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = () => doGenerate(false)
  const handleOverwrite = () => doGenerate(true)

  return (
    <div className="w-full max-w-4xl mx-auto px-10 md:px-20 py-10 animate-fade-in">
      {/* Back */}
      <button onClick={() => navigate('/')} className="btn-ghost flex items-center gap-2 text-sm mb-8 -ml-1">
        <ArrowLeft size={16} /> Back to Templates
      </button>

      {/* Title */}
      <div className="mb-8">
        <div className="text-xs font-bold text-accent-400 uppercase tracking-widest mb-1.5">{POLICY_LABELS[policyType]}</div>
        <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">Set Up Your Policy</h1>
        <p className="text-slate-400 text-sm mt-1">Answer a few questions and we'll generate a complete legal document.</p>
      </div>

      {/* Steps indicator */}
      <StepIndicator step={step} setStep={setStep} labels={['Project Details', 'Policy Questions', 'Style & Format']} />

      {/* Step content wrapped in a beautiful card */}
      <div className="mt-8 bg-navy-900/40 border border-navy-800/80 rounded-2xl p-6 md:p-10 backdrop-blur-md glow-orange animate-slide-up" key={step}>
        {step === 0 && (
          <div className="space-y-8">
            <div>
              <h2 className="font-bold text-slate-200 text-xl mb-1">Project Details</h2>
              <p className="text-xs text-slate-500">Provide the basic identifier and company details for this policy.</p>
            </div>
            
            <div className="space-y-8">
              <div>
                <label className="label-text flex items-center gap-1.5" style={{ display: 'flex', alignItems: 'center' }}>
                  <FileText size={16} className="text-accent-400" />
                  Project Name
                </label>
                <div className="relative">
                  <input
                    className="input-field"
                    placeholder="e.g. MyApp Privacy Policy 2024"
                    value={setup.project_name}
                    onChange={e => {
                      setSetup(p => ({ ...p, project_name: e.target.value }))
                      setConflictProject(null)
                    }}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1.5">This is a unique identifier used internally to save your project files.</p>
              </div>

              <div>
                <label className="label-text flex items-center gap-1.5" style={{ display: 'flex', alignItems: 'center' }}>
                  <Building2 size={16} className="text-accent-400" />
                  Company / Organization Name
                </label>
                <div className="relative">
                  <input
                    className="input-field"
                    placeholder="e.g. Acme Technologies Inc."
                    value={setup.company_name}
                    onChange={e => {
                      const val = e.target.value
                      setSetup(p => ({ ...p, company_name: val }))
                      setAnswers(prev => ({ ...prev, company_name: val }))
                    }}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1.5">The legal entity name that owns the application or website.</p>
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-navy-800/80 pb-4 mb-2">
              <div>
                <h2 className="font-bold text-slate-200 text-xl">Policy Questions</h2>
                <p className="text-xs text-slate-500 mt-0.5">Customize your policy content by answering these questions.</p>
              </div>
              <span className="badge bg-accent-500/10 text-accent-400 border border-accent-500/20 px-3 py-1 font-semibold text-xs self-start sm:self-center">
                {visibleQuestions.length} Questions Remaining
              </span>
            </div>
            
            <div className="space-y-8 divide-y divide-navy-800/40">
              {visibleQuestions.map((q, idx) => (
                <div key={q.id} className={idx > 0 ? "pt-8" : ""}>
                  <QuestionField 
                    question={q} 
                    value={answers[q.key]} 
                    onChange={handleAnswer} 
                    onToggleMulti={handleToggleMulti} 
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-8">
            <div>
              <h2 className="font-bold text-slate-200 text-xl mb-1">Tone, Length & Format</h2>
              <p className="text-xs text-slate-500">Fine-tune the output style and choose how your policy should be delivered.</p>
            </div>

            <div className="space-y-4">
              <label className="label-text">Writing Tone</label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {TONE_OPTIONS.map(opt => {
                  let Icon = Shield
                  if (opt.value === 'simplified') Icon = BookOpen
                  if (opt.value === 'strict_legal') Icon = Scale
                  return (
                    <OptionCard 
                      key={opt.value} 
                      option={opt} 
                      selected={tone === opt.value} 
                      onSelect={() => setToneLocal(opt.value)} 
                      icon={<Icon size={20} />}
                    />
                  )
                })}
              </div>
            </div>

            <div className="space-y-4">
              <label className="label-text">Document Length</label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {LENGTH_OPTIONS.map(opt => {
                  let Icon = AlignLeft
                  if (opt.value === 'medium') Icon = AlignCenter
                  if (opt.value === 'detailed') Icon = AlignJustify
                  return (
                    <OptionCard 
                      key={opt.value} 
                      option={opt} 
                      selected={length === opt.value} 
                      onSelect={() => setLengthLocal(opt.value)} 
                      icon={<Icon size={20} />}
                    />
                  )
                })}
              </div>
            </div>

            <div className="space-y-4">
              <label className="label-text">Export Format</label>
              <p className="text-xs text-slate-500 -mt-2">Select the preferred format for your finalized policy file.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                {FORMAT_OPTIONS.map(opt => {
                  const isSelected = outputFormat === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setOutputFormat(opt.value)}
                      className={`flex flex-col gap-2 p-5 rounded-2xl text-left cursor-pointer transition-all duration-200 ${
                        isSelected 
                          ? 'bg-navy-800/80 border-2 text-slate-100 shadow-[0_0_15px_rgba(240,120,16,0.1)]'
                          : 'bg-navy-900/40 border-2 border-navy-800 text-slate-400 hover:border-navy-700 hover:text-slate-200'
                      }`}
                      style={{
                        borderColor: isSelected ? opt.color : 'transparent',
                      }}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span 
                          className="text-sm font-bold transition-colors"
                          style={{ color: isSelected ? opt.color : '#94a3b8' }}
                        >
                          {opt.label}
                        </span>
                        <div 
                          className="w-2.5 h-2.5 rounded-full" 
                          style={{ backgroundColor: opt.color }}
                        />
                      </div>
                      <span className="text-xs text-slate-500 leading-normal">
                        {opt.desc}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Conflict: project already exists */}
      {conflictProject && (
        <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/8 px-4 py-4">
          <div className="flex items-start gap-3">
            <AlertCircle size={16} className="text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-300">
                Project &quot;{conflictProject.replace(/_/g, ' ')}&quot; already exists
              </p>
              <p className="text-xs text-slate-400 mt-1">
                You can overwrite it (deletes existing outputs) or go back and rename your project.
              </p>
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <button
              onClick={() => { setConflictProject(null); setSetup(p => ({ ...p, project_name: '' })) }}
              className="btn-secondary text-xs flex items-center gap-1.5"
            >
              <ArrowLeft size={12} /> Rename
            </button>
            <button
              onClick={handleOverwrite}
              disabled={loading}
              className="btn-primary text-xs flex items-center gap-1.5"
              style={{ background: 'linear-gradient(135deg,#d97706,#b45309)' }}
            >
              {loading ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
              Overwrite &amp; Regenerate
            </button>
          </div>
        </div>
      )}

      {/* Generic error */}
      {error && (
        <div className="mt-4 flex items-center gap-2 text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-xl px-4 py-3">
          <AlertCircle size={15} /> {error}
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between mt-14 pt-8 border-t border-navy-700/40">
        <button
          onClick={() => step > 0 ? setStep(s => s - 1) : navigate('/')}
          className="btn-secondary flex items-center gap-2"
        >
          <ArrowLeft size={16} /> {step === 0 ? 'Cancel' : 'Back'}
        </button>

        {step < 2 ? (
          <button
            onClick={() => setStep(s => s + 1)}
            disabled={step === 0 ? !canProceedSetup : !canProceedMCQ}
            className="btn-primary flex items-center gap-2"
          >
            Continue <ArrowRight size={16} />
          </button>
        ) : (
          !conflictProject && (
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="btn-primary flex items-center gap-2 min-w-[160px] justify-center"
            >
              {loading ? <><Loader2 size={16} className="animate-spin" /> Creating...</> : <><Check size={16} /> Generate Policy</>}
            </button>
          )
        )}
      </div>
    </div>
  )
}

/* ── Sub-components ── */

function StepIndicator({ step, setStep, labels }) {
  return (
    <div className="relative flex justify-between items-center w-full max-w-xl mx-auto mb-10 mt-6 px-4">
      {/* Background Line */}
      <div className="absolute top-5 left-8 right-8 h-0.5 bg-navy-800 -translate-y-1/2 -z-10" />

      {/* Progress Line */}
      <div
        className="absolute top-5 left-8 h-0.5 bg-gradient-to-r from-accent-500 to-accent-400 -translate-y-1/2 transition-all duration-300 -z-10"
        style={{ width: `${(step / (labels.length - 1)) * 100 - (step === 0 ? 0 : 4)}%`, maxWidth: 'calc(100% - 64px)' }}
      />

      {labels.map((label, i) => {
        const isActive = i === step
        const isCompleted = i < step
        return (
          <div key={i} className="flex flex-col items-center gap-2">
            <button
              type="button"
              disabled={i > step}
              onClick={() => setStep(i)}
              className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all duration-300 ${
                isCompleted
                  ? 'bg-accent-500 border-accent-500 text-white shadow-[0_0_12px_rgba(240,120,16,0.35)] cursor-pointer'
                  : isActive
                    ? 'bg-navy-900 border-accent-400 text-accent-400 shadow-[0_0_15px_rgba(255,159,53,0.25)] ring-4 ring-accent-400/10 cursor-default'
                    : 'bg-navy-950 border-navy-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {isCompleted ? <Check size={14} strokeWidth={3} /> : i + 1}
            </button>
            <span className={`text-[10px] md:text-xs font-bold uppercase tracking-wider transition-colors duration-300 ${
              isActive ? 'text-accent-400 font-extrabold' : isCompleted ? 'text-slate-300' : 'text-slate-600'
            }`}>
              {label}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function OptionCard({ option, selected, onSelect, icon }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex items-start gap-4 p-5 rounded-2xl text-left cursor-pointer transition-all duration-200 ${
        selected
          ? 'bg-accent-500/10 border-2 border-accent-400 text-slate-100 shadow-[0_0_15px_rgba(240,120,16,0.1)]'
          : 'bg-navy-900/40 border-2 border-navy-800 text-slate-400 hover:border-navy-700 hover:text-slate-200'
      }`}
      style={{ width: '100%', borderColor: selected ? '#f07810' : 'transparent' }}
    >
      {icon && (
        <div className={`p-2.5 rounded-xl transition-colors duration-200 ${
          selected ? 'bg-accent-400 text-navy-950' : 'bg-navy-800 text-slate-400'
        }`}>
          {icon}
        </div>
      )}
      <div className="flex-1">
        <span className={`block text-sm font-bold transition-colors ${selected ? 'text-accent-400' : 'text-slate-200'}`}>
          {option.label}
        </span>
        <span className="block text-xs text-slate-500 mt-1 leading-normal">
          {option.desc}
        </span>
      </div>
    </button>
  )
}

function QuestionField({ question, value, onChange, onToggleMulti }) {
  const { key, question: label, type, options, required, placeholder } = question

  return (
    <div className="space-y-3">
      <label className="label-text text-slate-200 font-semibold text-base block">
        {label}
        {required && <span className="text-accent-400 ml-1 font-bold">*</span>}
      </label>

      {type === 'text' && (
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
            {key.includes('url') || key.includes('website') ? (
              <Globe size={18} />
            ) : key.includes('email') || key.includes('contact') ? (
              <Mail size={18} />
            ) : (
              <FileText size={18} />
            )}
          </div>
          <input
            className="input-field !pl-11"
            placeholder={placeholder || ''}
            value={value || ''}
            onChange={e => onChange(key, e.target.value)}
          />
        </div>
      )}

      {type === 'boolean' && (
        <div className="flex flex-col sm:flex-row gap-3">
          {[{ v: true, l: 'Yes', desc: 'Applies to your company' }, { v: false, l: 'No', desc: 'Does not apply' }].map(({ v, l, desc }) => {
            const isSelected = value === v
            return (
              <button
                key={l}
                type="button"
                onClick={() => onChange(key, v)}
                className={`flex-1 flex items-center justify-between p-4 rounded-xl text-left border-2 transition-all duration-200 ${
                  isSelected
                    ? 'bg-accent-500/10 border-accent-400 text-slate-100 shadow-[0_0_15px_rgba(240,120,16,0.15)]'
                    : 'bg-navy-950/40 border-navy-800/85 text-slate-400 hover:border-navy-700 hover:text-slate-300'
                }`}
                style={{ borderColor: isSelected ? '#ff9f35' : 'transparent' }}
              >
                <div>
                  <span className="block font-bold text-sm text-slate-200">{l}</span>
                  <span className="block text-xs text-slate-500 mt-0.5">{desc}</span>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                  isSelected ? 'border-accent-400 bg-accent-400 text-navy-950' : 'border-navy-700'
                }`}>
                  {isSelected && <Check size={12} strokeWidth={4} />}
                </div>
              </button>
            )
          })}
        </div>
      )}

      {type === 'select' && (
        <div className="relative">
          <select
            className="input-field appearance-none pr-10"
            value={value || ''}
            onChange={e => onChange(key, e.target.value)}
          >
            <option value="">Select an option...</option>
            {options.map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-slate-500">
            <ChevronDown size={18} />
          </div>
        </div>
      )}

      {type === 'multi_select' && (
        <div className="flex flex-wrap gap-2.5 mt-2">
          {options.map(opt => {
            const sel = Array.isArray(value) && value.includes(opt)
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onToggleMulti(key, opt)}
                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all duration-200 cursor-pointer ${
                  sel
                    ? 'bg-accent-500/15 border-accent-500/80 text-accent-300 shadow-[0_0_12px_rgba(240,120,16,0.12)]'
                    : 'bg-navy-950/40 border-navy-800/85 text-slate-400 hover:border-navy-700 hover:text-slate-200'
                }`}
                style={{ borderColor: sel ? '#ff9f35' : 'transparent' }}
              >
                <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                  sel ? 'border-accent-400 bg-accent-400 text-navy-950' : 'border-navy-700'
                }`}>
                  {sel && <Check size={10} strokeWidth={4} />}
                </div>
                {opt}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}