import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { CheckCircle2, Circle, Loader2, AlertTriangle, Download, Edit3, StopCircle, ChevronDown, ChevronUp, Shield, Zap } from 'lucide-react'
import { useAppStore } from '../store/appStore'
import { useStream } from '../hooks/useStream'
import { analyzePolicy } from '../services/api'

const LABELS = {
  introduction:'Introduction', data_collection:'Data Collection', data_usage:'Data Usage',
  cookies:'Cookies', third_party_sharing:'Third-Party Sharing', user_rights:'User Rights',
  data_security:'Data Security', data_retention:'Data Retention', contact:'Contact Information',
  acceptance:'Acceptance', usage_rules:'Usage Rules', intellectual_property:'Intellectual Property',
  disclaimers:'Disclaimers', liabilities:'Limitation of Liability', termination:'Termination',
  governing_law:'Governing Law', what_are_cookies:'What Are Cookies', types_of_cookies:'Types of Cookies',
  cookie_usage:'Cookie Usage', third_party_cookies:'Third-Party Cookies', managing_cookies:'Managing Cookies',
  data_controller:'Data Controller', lawful_basis:'Lawful Basis', data_subject_rights:'Data Subject Rights',
  data_transfers:'Data Transfers', retention_periods:'Retention Periods', supervisory_authority:'Supervisory Authority',
  personal_information:'Personal Information', rights_california_residents:'CA Residents Rights',
  data_collection_disclosure:'Collection Disclosure', opt_out:'Opt-Out', non_discrimination:'Non-Discrimination',
  license_grant:'License Grant', restrictions:'Restrictions', ownership:'Ownership',
  disclaimer:'Disclaimer', limitation_of_liability:'Limitation of Liability',
}

export default function GeneratePage() {
  const { projectName, policyType } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const preferredFormat = new URLSearchParams(location.search).get('format') || 'pdf'
  const { generate, cancel } = useStream()
  const streamBoxRef = useRef(null)
  const [started, setStarted] = useState(false)
  const [viewMode, setViewMode] = useState('live')
  const [analysis, setAnalysis] = useState(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)

  const answers   = useAppStore(s => s.activeAnswers)
  const tone      = useAppStore(s => s.activeTone)
  const length    = useAppStore(s => s.activeLength)
  const phase     = useAppStore(s => s.generationPhase)
  const sectionProgress = useAppStore(s => s.sectionProgress)
  const currentSection  = useAppStore(s => s.currentSection)
  const currentLabel    = useAppStore(s => s.currentSectionLabel)
  const streamText      = useAppStore(s => s.streamText)
  const generatedSecs   = useAppStore(s => s.generatedSections)
  const genError        = useAppStore(s => s.generationError)

  useEffect(() => {
    if (streamBoxRef.current) streamBoxRef.current.scrollTop = streamBoxRef.current.scrollHeight
  }, [streamText])

  useEffect(() => {
    if (!started) { setStarted(true); generate({ projectName, policyType, answers, tone, length }) }
  }, [])

  useEffect(() => {
    if (phase === 'complete') {
      setAnalysisLoading(true)
      analyzePolicy(projectName, policyType, answers)
        .then(setAnalysis)
        .catch(() => {})
        .finally(() => setAnalysisLoading(false))
    }
  }, [phase])

  const done  = sectionProgress.filter(s => s.status === 'done' || s.status === 'error').length
  const total = sectionProgress.length
  const pct   = total > 0 ? Math.round((done / total) * 100) : 0

  return (
    <div style={{ display:'flex', height:'100%' }} className="animate-fade-in">

      {/* Sidebar */}
      <div style={{ width:'230px', flexShrink:0, display:'flex', flexDirection:'column', borderRight:'1px solid rgba(46,84,144,.3)', background:'rgba(7,14,29,.5)' }}>
        <div style={{ padding:'20px 16px', borderBottom:'1px solid rgba(46,84,144,.25)' }}>
          <div style={{ fontSize:'11px', fontWeight:700, color:'#f07810', textTransform:'uppercase', letterSpacing:'.08em', marginBottom:'4px' }}>{policyType?.toUpperCase()}</div>
          <div style={{ fontSize:'15px', fontWeight:700, color:'#e8edf5', lineHeight:1.3 }}>{projectName?.replace(/_/g,' ')}</div>
          {total > 0 && (
            <div style={{ marginTop:'14px' }}>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:'12px', color:'#4b6286', marginBottom:'6px' }}>
                <span>{done}/{total} sections</span><span>{pct}%</span>
              </div>
              <div className="progress-track" style={{ height:'5px' }}>
                <div className="progress-fill" style={{ width:`${pct}%`, height:'100%' }} />
              </div>
            </div>
          )}
        </div>

        <div style={{ flex:1, overflowY:'auto', padding:'8px' }}>
          {sectionProgress.length === 0 && phase === 'generating' && (
            <div style={{ display:'flex', alignItems:'center', gap:'8px', padding:'12px 8px', fontSize:'13px', color:'#4b6286' }}>
              <Loader2 size={14} className="animate-spin" /> Initializing...
            </div>
          )}
          {sectionProgress.map(sec => <SectionRow key={sec.section} sec={sec} isCurrent={sec.section === currentSection} />)}
        </div>

        {/* Compliance coverage — shown after complete */}
        {phase === 'complete' && (
          <div style={{ padding:'10px', borderTop:'1px solid rgba(46,84,144,.25)' }}>
            {analysisLoading && (
              <div style={{ display:'flex', alignItems:'center', gap:'7px', fontSize:'12px', color:'#4b6286', padding:'8px' }}>
                <Loader2 size={12} className="animate-spin" /> Analysing compliance...
              </div>
            )}
            {analysis && (
              <div style={{ padding:'12px', borderRadius:'10px', background:'rgba(7,14,29,.7)', border:'1px solid rgba(46,84,144,.25)' }}>
                <div style={{ display:'flex', alignItems:'center', gap:'7px', marginBottom:'10px' }}>
                  <Shield size={13} style={{ color: analysis.coverage.overall_coverage >= 80 ? '#34d399' : '#fbbf24' }} />
                  <span style={{ fontSize:'12px', fontWeight:700, color:'#94a3b8' }}>Compliance</span>
                  <span style={{ marginLeft:'auto', fontSize:'14px', fontWeight:800,
                    color: analysis.coverage.overall_coverage >= 80 ? '#34d399' : '#fbbf24' }}>
                    {analysis.coverage.overall_coverage}%
                  </span>
                </div>
                {Object.entries(analysis.coverage.frameworks || {}).map(([fw, data]) => (
                  <div key={fw} style={{ marginBottom:'7px' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', fontSize:'12px', color:'#4b6286', marginBottom:'3px' }}>
                      <span>{fw}</span><span>{data.coverage}%</span>
                    </div>
                    <div style={{ height:'4px', background:'rgba(46,84,144,.3)', borderRadius:'2px' }}>
                      <div style={{ height:'100%', borderRadius:'2px', width:`${data.coverage}%`,
                        background: data.coverage >= 80 ? '#34d399' : data.coverage >= 50 ? '#fbbf24' : '#f87171' }} />
                    </div>
                  </div>
                ))}
                {analysis.suggestions?.length > 0 && (
                  <div style={{ marginTop:'10px', fontSize:'12px', color:'#fbbf24' }}>
                    ⚠ {analysis.suggestions.length} suggestion{analysis.suggestions.length > 1 ? 's' : ''}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {phase === 'generating' && (
          <div style={{ padding:'10px', borderTop:'1px solid rgba(46,84,144,.25)' }}>
            <button onClick={cancel} style={{
              width:'100%', display:'flex', alignItems:'center', justifyContent:'center', gap:'7px',
              fontSize:'13px', color:'#94a3b8', background:'rgba(248,113,113,.06)',
              border:'1px solid rgba(248,113,113,.2)', borderRadius:'8px', padding:'9px', cursor:'pointer',
            }}>
              <StopCircle size={14} /> Stop Generation
            </button>
          </div>
        )}
      </div>

      {/* Main content */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', minWidth:0 }}>
        {/* Topbar */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'13px 22px', borderBottom:'1px solid rgba(46,84,144,.3)', background:'rgba(7,14,29,.5)', flexShrink:0 }}>
          <div style={{ display:'flex', alignItems:'center', gap:'8px', fontSize:'14px' }}>
            {phase === 'generating' && <><Loader2 size={15} className="animate-spin" style={{ color:'#fbbf24' }} /><span style={{ color:'#fbbf24', fontWeight:600 }}>Generating:</span><span style={{ color:'#94a3b8' }}>{currentLabel}</span></>}
            {phase === 'complete' && <><CheckCircle2 size={15} style={{ color:'#34d399' }} /><span style={{ color:'#34d399', fontWeight:600 }}>Policy Generated Successfully</span></>}
            {phase === 'error' && <><AlertTriangle size={15} style={{ color:'#f87171' }} /><span style={{ color:'#f87171' }}>Error: {genError}</span></>}
            {phase === 'idle' && <span style={{ color:'#4b6286' }}>Preparing...</span>}
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
            <div style={{ display:'flex', background:'rgba(13,30,58,.8)', border:'1px solid rgba(46,84,144,.3)', borderRadius:'8px', padding:'3px', gap:'2px' }}>
              {['live','sections'].map(v => (
                <button key={v} onClick={() => setViewMode(v)} style={{
                  padding:'5px 14px', borderRadius:'6px', fontSize:'13px', fontWeight:600,
                  border:'none', cursor:'pointer', transition:'all .14s',
                  background: viewMode===v ? 'rgba(30,61,110,.8)' : 'transparent',
                  color: viewMode===v ? '#e8edf5' : '#7a94bb',
                }}>{v === 'live' ? '⚡ Live' : '📄 Sections'}</button>
              ))}
            </div>
            {phase === 'complete' && <>
              <button className="btn-secondary" style={{ padding:'8px 16px', fontSize:'14px', display:'flex', alignItems:'center', gap:'7px' }}
                onClick={() => navigate(`/editor/${projectName}/${policyType}`)}>
                <Edit3 size={14} /> Edit
              </button>
              <button className="btn-primary" style={{ padding:'8px 16px', fontSize:'14px', display:'flex', alignItems:'center', gap:'7px' }}
                onClick={() => navigate(`/export/${projectName}/${policyType}?format=${preferredFormat}`)}>
                <Download size={14} /> Export
              </button>
            </>}
          </div>
        </div>

        <div style={{ flex:1, overflow:'hidden' }}>
          {viewMode === 'live'
            ? <LiveView streamText={streamText} currentLabel={currentLabel} phase={phase} boxRef={streamBoxRef} />
            : <SectionsView sections={generatedSecs} progress={sectionProgress} analysis={analysis} />
          }
        </div>
      </div>
    </div>
  )
}

function LiveView({ streamText, currentLabel, phase, boxRef }) {
  return (
    <div ref={boxRef} className="stream-terminal" style={{ height:'100%', overflowY:'auto', padding:'24px 28px', borderRadius:0, border:'none' }}>
      {currentLabel && phase === 'generating' && (
        <div style={{ color:'#f07810', fontWeight:700, marginBottom:'12px', display:'flex', alignItems:'center', gap:'8px' }}>
          <span className="animate-blink" style={{ fontSize:'16px' }}>▶</span>
          <span>[Generating: {currentLabel}...]</span>
        </div>
      )}
      <div style={{ color:'#94bdd9', whiteSpace:'pre-wrap', lineHeight:1.85, fontSize:'15px' }}>
        {(streamText || '').replace(/\*\*/g, '')}
        {phase === 'generating' && <span className="animate-blink" style={{ color:'#f07810', fontWeight:'bold' }}> █</span>}
      </div>
      {phase === 'complete' && !streamText && (
        <div style={{ textAlign:'center', marginTop:'80px', color:'#34d399' }}>
          <CheckCircle2 size={44} style={{ margin:'0 auto 12px' }} />
          <div style={{ fontSize:'20px', fontWeight:700 }}>Generation Complete</div>
          <p style={{ fontSize:'14px', color:'#4b6286', marginTop:'6px' }}>Switch to Sections view or click Edit.</p>
        </div>
      )}
      {phase === 'idle' && (
        <div style={{ display:'flex', alignItems:'center', gap:'10px', fontSize:'14px', color:'#4b6286' }}>
          <Loader2 size={16} className="animate-spin" /> Connecting to Ollama...
        </div>
      )}
    </div>
  )
}

function SectionsView({ sections, progress, analysis }) {
  const [open, setOpen] = useState(null)
  const entries = Object.entries(sections)
  if (!entries.length) return (
    <div style={{ height:'100%', display:'flex', alignItems:'center', justifyContent:'center', color:'#4b6286', fontSize:'15px' }}>
      Sections appear here as they are generated.
    </div>
  )
  return (
    <div style={{ height:'100%', overflowY:'auto', padding:'20px 24px', display:'flex', flexDirection:'column', gap:'10px' }}>
      {analysis?.suggestions?.length > 0 && (
        <div style={{ padding:'14px 18px', borderRadius:'10px', background:'rgba(251,191,36,.06)', border:'1px solid rgba(251,191,36,.2)', marginBottom:'4px' }}>
          <p style={{ fontSize:'13px', fontWeight:700, color:'#fbbf24', marginBottom:'10px' }}>⚠ Suggested Additions</p>
          {analysis.suggestions.map((s, i) => (
            <div key={i} style={{ fontSize:'13px', color:'#94a3b8', marginBottom:'6px' }}>
              <span style={{ color: s.severity === 'high' ? '#f87171' : '#fbbf24', marginRight:'6px' }}>
                {s.severity === 'high' ? '●' : '○'}
              </span>
              <strong>{s.clause}</strong> — {s.reason}
            </div>
          ))}
        </div>
      )}
      {entries.map(([key, content]) => {
        const sec   = progress.find(s => s.section === key)
        const label = sec?.label || LABELS[key] || key.replace(/_/g,' ')
        const isOpen = open === key
        return (
          <div key={key} className="card animate-slide-up" style={{ overflow:'hidden' }}>
            <button onClick={() => setOpen(isOpen ? null : key)} style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'15px 18px', background:'transparent', border:'none', cursor:'pointer' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                <CheckCircle2 size={15} style={{ color:'#34d399', flexShrink:0 }} />
                <span style={{ fontWeight:600, fontSize:'15px', color:'#e8edf5' }}>{label}</span>
              </div>
              {isOpen ? <ChevronUp size={14} style={{ color:'#4b6286' }} /> : <ChevronDown size={14} style={{ color:'#4b6286' }} />}
            </button>
            {isOpen && (
              <div style={{ padding:'0 18px 18px', borderTop:'1px solid rgba(46,84,144,.25)', paddingTop:'14px' }} className="animate-slide-up">
                <p style={{ fontSize:'14px', color:'#94a3b8', lineHeight:1.85, whiteSpace:'pre-wrap' }}>{typeof content === 'string' ? content.replace(/\*\*/g, '') : String(content || '')}</p>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function SectionRow({ sec, isCurrent }) {
  const { status, label } = sec
  return (
    <div style={{ display:'flex', alignItems:'center', gap:'9px', padding:'9px 10px', borderRadius:'8px', marginBottom:'2px',
      background: isCurrent ? 'rgba(240,120,16,.08)' : 'transparent',
      border:`1px solid ${isCurrent ? 'rgba(240,120,16,.18)' : 'transparent'}`, transition:'all .15s' }}>
      <div style={{ flexShrink:0 }}>
        {status === 'done'       && <CheckCircle2 size={13} style={{ color:'#34d399' }} />}
        {status === 'generating' && <Loader2 size={13} className="animate-spin" style={{ color:'#f07810' }} />}
        {status === 'pending'    && <Circle size={13} style={{ color:'#1e3d6e' }} />}
        {status === 'error'      && <AlertTriangle size={13} style={{ color:'#fb923c' }} />}
      </div>
      <span style={{ fontSize:'13px', fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
        color: status==='done' ? '#94a3b8' : status==='generating' ? '#f09050' : status==='error' ? '#fb923c' : '#3a6baa' }}>
        {label}
      </span>
    </div>
  )
}