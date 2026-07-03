import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Shield, Scale, Cookie, Globe, BookOpen, FileText, Plus, ChevronRight, Zap } from 'lucide-react'
import { useAppStore } from '../store/appStore'
import { getOllamaStatus } from '../services/api'

const TEMPLATES = [
  { id:'privacy', name:'Privacy Policy',     desc:'GDPR & CCPA compliant data policy', icon:Shield,   color:'#4f8ef7', bg:'rgba(79,142,247,.1)',   border:'rgba(79,142,247,.25)',  badge:'Popular',   badgeStyle:{background:'rgba(79,142,247,.15)',color:'#7eb0ff'} },
  { id:'terms',   name:'Terms & Conditions', desc:'Comprehensive usage terms',           icon:Scale,    color:'#fbbf24', bg:'rgba(251,191,36,.08)',  border:'rgba(251,191,36,.22)', badge:null },
  { id:'cookie',  name:'Cookie Policy',      desc:'ePrivacy Directive compliant',        icon:Cookie,   color:'#f59e0b', bg:'rgba(245,158,11,.08)',  border:'rgba(245,158,11,.22)', badge:null },
  { id:'gdpr',    name:'GDPR Compliance',    desc:'Full EU data protection notice',      icon:Globe,    color:'#34d399', bg:'rgba(52,211,153,.08)',  border:'rgba(52,211,153,.22)', badge:'EU', badgeStyle:{background:'rgba(52,211,153,.12)',color:'#34d399'} },
  { id:'ccpa',    name:'CCPA Policy',        desc:'California Consumer Privacy Act',     icon:BookOpen, color:'#a78bfa', bg:'rgba(167,139,250,.08)', border:'rgba(167,139,250,.22)',badge:'CA', badgeStyle:{background:'rgba(167,139,250,.12)',color:'#c4b5fd'} },
  { id:'eula',    name:'EULA Agreement',     desc:'End-user license for software',       icon:FileText, color:'#94a3b8', bg:'rgba(148,163,184,.06)', border:'rgba(148,163,184,.18)',badge:null },
  { id:'custom',  name:'Custom Policy',      desc:'Build any policy from scratch',       icon:Plus,     color:'#f07810', bg:'rgba(240,120,16,.06)', border:'rgba(240,120,16,.25)', badge:null },
]

const FILTERS = ['All Templates','Privacy Policies','Terms & Conditions','Cookie Policies']

const filterFn = (filter, t) => {
  if (filter === 'Privacy Policies')    return ['privacy','gdpr','ccpa'].includes(t.id)
  if (filter === 'Terms & Conditions')  return ['terms','eula'].includes(t.id)
  if (filter === 'Cookie Policies')     return t.id === 'cookie'
  return true
}

export default function Dashboard() {
  const navigate        = useNavigate()
  const setOllamaStatus = useAppStore(s => s.setOllamaStatus)
  const ollamaStatus    = useAppStore(s => s.ollamaStatus)
  const [filter, setFilter] = useState('All Templates')
  const [search, setSearch] = useState('')

  useEffect(() => {
    getOllamaStatus().then(setOllamaStatus).catch(() => setOllamaStatus({ status:'NOT_INSTALLED' }))
  }, [])

  const visible = TEMPLATES.filter(t => {
    if (t.custom) return filter === 'All Templates'
    if (search)   return t.name.toLowerCase().includes(search.toLowerCase())
    return filterFn(filter, t)
  })

  return (
    <div style={{ padding:'32px', maxWidth:'1200px' }} className="animate-fade-in">
      {/* Header row */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:'28px' }}>
        <div>
          <h1 style={{ fontSize:'28px', fontWeight:800, color:'#e8edf5', marginBottom:'5px' }}>
            Welcome, John! <span style={{ color:'#94a3b8', fontWeight:400 }}>Generate Your Policy Document</span>
          </h1>
          <p style={{ fontSize:'15px', color:'#4b6286' }}>AI-powered legal policies, generated entirely on your machine. No cloud. No subscriptions.</p>
        </div>
        {ollamaStatus && (
          <div style={{
            display:'flex', alignItems:'center', gap:'7px', padding:'7px 13px',
            borderRadius:'10px', fontSize:'13px', fontWeight:600, flexShrink:0,
            background: ollamaStatus.status==='READY' ? 'rgba(52,211,153,.08)' : 'rgba(251,191,36,.08)',
            border:`1px solid ${ollamaStatus.status==='READY' ? 'rgba(52,211,153,.25)' : 'rgba(251,191,36,.25)'}`,
            color: ollamaStatus.status==='READY' ? '#34d399' : '#fbbf24',
          }}>
            <div className={ollamaStatus.status==='READY' ? 'dot-green' : 'dot-yellow'} />
            {ollamaStatus.status==='READY' ? 'AI Ready' : ollamaStatus.status.replace(/_/g,' ')}
          </div>
        )}
      </div>

      {/* Filter bar + search */}
      <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'24px', flexWrap:'wrap' }}>
        <div style={{ display:'flex', background:'rgba(13,30,58,.8)', border:'1px solid rgba(46,84,144,.3)', borderRadius:'12px', padding:'4px', gap:'2px' }}>
          {FILTERS.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                padding:'6px 14px', borderRadius:'8px', fontSize:'14px', fontWeight:600,
                border:'none', cursor:'pointer', transition:'all .15s',
                background: filter===f ? 'linear-gradient(135deg,#f07810,#d4620b)' : 'transparent',
                color:       filter===f ? '#fff' : '#7a94bb',
                boxShadow:   filter===f ? '0 2px 8px rgba(240,120,16,.3)' : 'none',
              }}
            >{f}</button>
          ))}
        </div>
        <div style={{ position:'relative', marginLeft:'auto', minWidth:'200px' }}>
          <Search size={13} style={{ position:'absolute', left:'11px', top:'50%', transform:'translateY(-50%)', color:'#4b6286', pointerEvents:'none' }} />
          <input
            type="text"
            placeholder="Search templates..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field"
            style={{ paddingLeft:'32px', paddingTop:'8px', paddingBottom:'8px' }}
          />
        </div>
      </div>

      {/* Template heading */}
      <div style={{ marginBottom:'16px' }}>
        <h2 style={{ fontSize:'18px', fontWeight:700, color:'#e8edf5' }}>Choose a Template to Start</h2>
        <p style={{ fontSize:'14px', color:'#4b6286', marginTop:'4px' }}>Select a template to generate your policy document.</p>
      </div>

      {/* Grid */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(210px,1fr))', gap:'14px' }} className="stagger">
        {visible.map(t => <TemplateCard key={t.id} t={t} onClick={() => navigate(`/new/${t.id}`)} />)}
      </div>

      {/* Help banner */}
      <div style={{
        marginTop:'28px', display:'flex', alignItems:'center', justifyContent:'space-between',
        background:'rgba(21,45,82,.45)', border:'1px solid rgba(46,84,144,.3)',
        borderRadius:'14px', padding:'16px 20px',
      }}>
        <div>
          <p style={{ fontWeight:700, fontSize:'15px', color:'#e8edf5', display:'flex', alignItems:'center', gap:'7px' }}>
            <Zap size={15} style={{ color:'#f07810' }} /> Need Help?
          </p>
          <p style={{ fontSize:'14px', color:'#4b6286', marginTop:'4px' }}>Learn how to create your perfect policy document.</p>
        </div>
        <button className="btn-secondary" style={{ display:'flex', alignItems:'center', gap:'7px', fontSize:'14px', flexShrink:0 }}>
          View Tutorial <ChevronRight size={13} />
        </button>
      </div>
    </div>
  )
}

function TemplateCard({ t, onClick }) {
  const Icon = t.icon
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="animate-slide-up"
      style={{
        position:'relative', display:'flex', flexDirection:'column', alignItems:'center',
        textAlign:'center', padding:'24px 16px 20px',
        background: hovered ? `linear-gradient(160deg, ${t.bg}, rgba(7,14,29,.4))` : t.bg,
        border:`1px solid ${hovered ? t.border : 'rgba(46,84,144,.25)'}`,
        borderRadius:'16px', cursor:'pointer',
        transition:'all .2s ease',
        transform: hovered ? 'translateY(-3px) scale(1.02)' : 'none',
        boxShadow: hovered ? `0 8px 30px rgba(0,0,0,.35), 0 0 20px ${t.bg}` : 'none',
        borderStyle: 'solid',
        opacity: 1,
      }}
    >
      {t.badge && (
        <span style={{
          position:'absolute', top:'10px', right:'10px',
          ...t.badgeStyle, padding:'2px 8px', borderRadius:'999px', fontSize:'10px', fontWeight:700
        }}>{t.badge}</span>
      )}
      <div style={{
        width:'60px', height:'60px', borderRadius:'14px', marginBottom:'12px',
        background:`rgba(7,14,29,.5)`, border:`1px solid ${t.border}`,
        display:'flex', alignItems:'center', justifyContent:'center',
        transition:'transform .2s',
        transform: hovered ? 'scale(1.08)' : 'scale(1)',
      }}>
        <Icon size={26} style={{ color: t.color }} />
      </div>
      <div style={{ fontWeight:700, fontSize:'15px', color:'#e8edf5', marginBottom:'6px' }}>{t.name}</div>
      <div style={{ fontSize:'13px', color:'#4b6286', lineHeight:1.55 }}>{t.desc}</div>
    </div>
  )
}