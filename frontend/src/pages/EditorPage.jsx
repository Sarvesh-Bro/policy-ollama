import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Save, Download, CheckCircle2, Loader2, FileText, RefreshCw } from 'lucide-react'
import { getPolicyOutput } from '../services/api'
import { useAppStore } from '../store/appStore'

const SECTION_LABELS_MAP = {
  introduction:'Introduction', data_collection:'Data Collection',
  data_usage:'Data Usage', cookies:'Cookies', third_party_sharing:'Third-Party Sharing',
  user_rights:'User Rights', data_security:'Data Security', data_retention:'Data Retention',
  contact:'Contact Information', acceptance:'Acceptance of Terms', usage_rules:'Usage Rules',
  intellectual_property:'Intellectual Property', disclaimers:'Disclaimers',
  liabilities:'Limitation of Liability', termination:'Termination', governing_law:'Governing Law',
  what_are_cookies:'What Are Cookies', types_of_cookies:'Types of Cookies',
  cookie_usage:'Cookie Usage', third_party_cookies:'Third-Party Cookies',
  managing_cookies:'Managing Cookies', data_controller:'Data Controller',
  lawful_basis:'Lawful Basis', data_subject_rights:'Data Subject Rights',
  data_transfers:'Data Transfers', retention_periods:'Retention Periods',
  supervisory_authority:'Supervisory Authority',
}

const POLICY_TITLES = {
  privacy:'Privacy Policy', terms:'Terms & Conditions', cookie:'Cookie Policy',
  gdpr:'GDPR Notice', ccpa:'CCPA Notice', eula:'EULA Agreement', custom:'Custom Policy',
}

export default function EditorPage() {
  const { projectName, policyType } = useParams()
  const navigate    = useNavigate()
  const storeOutput = useAppStore(s => s.generatedSections)

  const [sections, setSections] = useState({})
  const [loading,  setLoading]  = useState(true)
  const [saved,    setSaved]    = useState(false)
  const [dirty,    setDirty]    = useState(false)
  const [activeSection, setActiveSection] = useState(null)

  useEffect(() => {
    if (storeOutput && Object.keys(storeOutput).length > 0) {
      setSections(storeOutput)
      setLoading(false)
      setActiveSection(Object.keys(storeOutput)[0])
    } else {
      getPolicyOutput(projectName, policyType)
        .then(data => {
          const secs = data.sections || {}
          setSections(secs)
          setActiveSection(Object.keys(secs)[0] || null)
          setLoading(false)
        })
        .catch(() => setLoading(false))
    }
  }, [projectName, policyType])

  const handleEdit = (key, value) => {
    setSections(p => ({ ...p, [key]: value }))
    setDirty(true)
    setSaved(false)
  }

  const handleSave = () => {
    setSaved(true)
    setDirty(false)
    setTimeout(() => setSaved(false), 2500)
  }

  const sectionEntries = Object.entries(sections)
  const totalChars = sectionEntries.reduce((sum, [, v]) => sum + v.length, 0)

  if (loading) {
    return (
      <div style={{ height:'100%', display:'flex', alignItems:'center', justifyContent:'center' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'12px', color:'#4b6286' }}>
          <Loader2 size={18} className="animate-spin" /> Loading policy...
        </div>
      </div>
    )
  }

  return (
    <div style={{ display:'flex', height:'100%', overflow:'hidden' }} className="animate-fade-in">

      {/* ── Left section nav ── */}
      <div style={{
        width:'220px', flexShrink:0, display:'flex', flexDirection:'column',
        borderRight:'1px solid rgba(46,84,144,.3)', background:'rgba(7,14,29,.5)',
        overflowY:'auto',
      }}>
        {/* Header */}
        <div style={{ padding:'16px 14px', borderBottom:'1px solid rgba(46,84,144,.25)', flexShrink:0 }}>
          <div style={{ fontSize:'13px', fontWeight:700, color:'#f07810', textTransform:'uppercase', letterSpacing:'.08em', marginBottom:'3px' }}>
            {POLICY_TITLES[policyType] || policyType}
          </div>
          <div style={{ fontSize:'15px', fontWeight:700, color:'#e8edf5', lineHeight:1.3, marginBottom:'10px' }}>
            {projectName?.replace(/_/g,' ')}
          </div>
          <div style={{ display:'flex', gap:'8px', fontSize:'13px', color:'#3a6baa' }}>
            <span>{sectionEntries.length} sections</span>
            <span>·</span>
            <span>{(totalChars / 1000).toFixed(1)}k chars</span>
          </div>
        </div>

        {/* Section list */}
        <div style={{ padding:'8px', flex:1 }}>
          {sectionEntries.map(([key, content], i) => {
            const label = SECTION_LABELS_MAP[key] || key.replace(/_/g,' ').replace(/\b\w/g, c => c.toUpperCase())
            const isActive = activeSection === key
            return (
              <button
                key={key}
                onClick={() => setActiveSection(key)}
                style={{
                  width:'100%', display:'flex', alignItems:'center', gap:'8px',
                  padding:'9px 10px', borderRadius:'8px', marginBottom:'2px',
                  background: isActive ? 'rgba(240,120,16,.1)' : 'transparent',
                  border:`1px solid ${isActive ? 'rgba(240,120,16,.2)' : 'transparent'}`,
                  cursor:'pointer', textAlign:'left', transition:'all .14s',
                }}
                onMouseEnter={e => { if (!isActive) e.currentTarget.style.background='rgba(46,84,144,.15)' }}
                onMouseLeave={e => { if (!isActive) e.currentTarget.style.background='transparent' }}
              >
                <span style={{
                  width:'20px', height:'20px', borderRadius:'6px', flexShrink:0,
                  background: isActive ? 'rgba(240,120,16,.2)' : 'rgba(46,84,144,.3)',
                  border:`1px solid ${isActive ? 'rgba(240,120,16,.35)' : 'rgba(46,84,144,.4)'}`,
                  display:'flex', alignItems:'center', justifyContent:'center',
                  fontSize:'12px', fontWeight:700, color: isActive ? '#f07810' : '#4b6286',
                }}>{i + 1}</span>
                <span style={{
                  fontSize:'14px', fontWeight: isActive ? 600 : 400,
                  color: isActive ? '#f09050' : '#7a94bb',
                  overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
                }}>{label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Right: editor ── */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>

        {/* Top toolbar */}
        <div style={{
          display:'flex', alignItems:'center', justifyContent:'space-between',
          padding:'12px 24px', borderBottom:'1px solid rgba(46,84,144,.3)',
          background:'rgba(7,14,29,.5)', flexShrink:0,
        }}>
          <button
            onClick={() => navigate(-1)}
            style={{
              display:'flex', alignItems:'center', gap:'6px',
              fontSize:'14px', color:'#7a94bb', background:'none', border:'none', cursor:'pointer',
              transition:'color .14s',
            }}
            onMouseEnter={e => e.currentTarget.style.color='#e8edf5'}
            onMouseLeave={e => e.currentTarget.style.color='#7a94bb'}
          >
            <ArrowLeft size={14} /> Back
          </button>

          <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
            {saved && (
              <div style={{ display:'flex', alignItems:'center', gap:'6px', fontSize:'14px', color:'#34d399' }}>
                <CheckCircle2 size={14} /> Saved
              </div>
            )}
            {dirty && !saved && (
              <span style={{ fontSize:'13px', color:'#fbbf24', padding:'3px 10px', background:'rgba(251,191,36,.1)', borderRadius:'6px', border:'1px solid rgba(251,191,36,.25)' }}>
                Unsaved changes
              </span>
            )}
            <button
              onClick={handleSave}
              disabled={!dirty}
              className="btn-secondary"
              style={{ display:'flex', alignItems:'center', gap:'7px', fontSize:'14px', padding:'9px 16px', opacity: dirty ? 1 : 0.4 }}
            >
              <Save size={13} /> Save
            </button>
            <button
              onClick={() => navigate(`/export/${projectName}/${policyType}`)}
              className="btn-primary"
              style={{ display:'flex', alignItems:'center', gap:'7px', fontSize:'14px', padding:'9px 16px' }}
            >
              <Download size={13} /> Export
            </button>
          </div>
        </div>

        {/* Editor content */}
        <div style={{ flex:1, overflowY:'auto', padding:'28px 32px' }}>
          {sectionEntries.length === 0 ? (
            <div style={{ textAlign:'center', paddingTop:'80px', color:'#4b6286' }}>
              <FileText size={40} style={{ margin:'0 auto 16px', opacity:0.3 }} />
              <p style={{ fontWeight:600 }}>No policy content found.</p>
              <p style={{ fontSize:'14px', marginTop:'8px', marginBottom:'22px' }}>Generate a policy first.</p>
              <button onClick={() => navigate('/')} className="btn-secondary" style={{ fontSize:'14px' }}>Go to Dashboard</button>
            </div>
          ) : (
            <div style={{ maxWidth:'820px' }}>
              {sectionEntries.map(([key, content], i) => {
                const label = SECTION_LABELS_MAP[key] || key.replace(/_/g,' ').replace(/\b\w/g, c => c.toUpperCase())
                const isActive = activeSection === key
                return (
                  <div
                    key={key}
                    id={`section-${key}`}
                    style={{
                      marginBottom:'24px',
                      borderRadius:'14px',
                      border:`1px solid ${isActive ? 'rgba(240,120,16,.25)' : 'rgba(46,84,144,.25)'}`,
                      background: isActive ? 'rgba(240,120,16,.03)' : 'rgba(21,45,82,.25)',
                      overflow:'hidden',
                      transition:'border-color .2s',
                    }}
                    onClick={() => setActiveSection(key)}
                  >
                    {/* Section header */}
                    <div style={{
                      display:'flex', alignItems:'center', gap:'12px',
                      padding:'14px 20px', borderBottom:'1px solid rgba(46,84,144,.2)',
                      background: isActive ? 'rgba(240,120,16,.05)' : 'rgba(7,14,29,.4)',
                    }}>
                      <span style={{
                        width:'26px', height:'26px', borderRadius:'8px', flexShrink:0,
                        background: isActive ? 'rgba(240,120,16,.2)' : 'rgba(46,84,144,.3)',
                        border:`1px solid ${isActive ? 'rgba(240,120,16,.4)' : 'rgba(46,84,144,.45)'}`,
                        display:'flex', alignItems:'center', justifyContent:'center',
                        fontSize:'13px', fontWeight:700,
                        color: isActive ? '#f07810' : '#4b6286',
                      }}>{i + 1}</span>
                      <h3 style={{
                        fontSize:'14px', fontWeight:700,
                        color: isActive ? '#f5c050' : '#94a3b8',
                        flex:1,
                      }}>{label}</h3>
                      <span style={{ fontSize:'13px', color:'#3a6baa', fontFamily:'var(--font-mono)' }}>
                        {content.length.toLocaleString()} chars
                      </span>
                    </div>

                    {/* Textarea */}
                    <textarea
                      className="focus:outline-none"
                      style={{
                        width:'100%', display:'block',
                        background:'transparent',
                        padding:'18px 20px',
                        fontSize:'15px', color:'#b0c0d8',
                        lineHeight:'1.85',
                        resize:'vertical',
                        minHeight:'120px',
                        border:'none',
                        fontFamily:'inherit',
                        transition:'background .15s',
                      }}
                      value={content}
                      onChange={e => handleEdit(key, e.target.value)}
                      rows={Math.max(5, Math.ceil(content.length / 90))}
                      onFocus={e => { setActiveSection(key); e.target.style.background='rgba(46,84,144,.07)' }}
                      onBlur={e => e.target.style.background='transparent'}
                    />
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}