import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Clock, Star, Archive, Plus, Cpu } from 'lucide-react'
import { useAppStore } from '../../store/appStore'

const NAV = [
  { to:'/projects',   icon:Clock,    label:'Recent Policies' },
  { to:'/favorites',  icon:Star,     label:'Favorites' },
  { to:'/archived',   icon:Archive,  label:'Archived' },
]

const navStyle = (isActive) => ({
  display:'flex', alignItems:'center', gap:'9px',
  padding:'9px 10px', borderRadius:'10px', textDecoration:'none',
  fontSize:'13px', fontWeight:500, marginBottom:'2px',
  transition:'all .14s',
  background: isActive ? 'rgba(240,120,16,.1)' : 'transparent',
  color:       isActive ? '#ff9f35' : '#7a94bb',
  border:`1px solid ${isActive ? 'rgba(240,120,16,.2)' : 'transparent'}`,
})

export default function Sidebar() {
  const navigate     = useNavigate()
  const ollamaStatus = useAppStore(s => s.ollamaStatus)

  const dot   = { READY:'dot-green', NOT_RUNNING:'dot-yellow', MODEL_MISSING:'dot-yellow', NOT_INSTALLED:'dot-red' }
  const label = { READY:'Online & Ready', NOT_RUNNING:'Ollama Offline', MODEL_MISSING:'Model Missing', NOT_INSTALLED:'Not Installed' }

  const dotClass  = dot[ollamaStatus?.status]  || 'dot-red'
  const labelText = label[ollamaStatus?.status] || 'Checking...'

  return (
    <aside style={{
      width:'228px', flexShrink:0, display:'flex', flexDirection:'column',
      height:'100vh', background:'rgba(7,14,29,0.92)',
      borderRight:'1px solid rgba(46,84,144,0.3)',
    }}>
      {/* Logo */}
      <div style={{ padding:'18px 16px 14px', borderBottom:'1px solid rgba(46,84,144,0.25)' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
          <div style={{
            width:'36px', height:'36px', borderRadius:'10px',
            background:'linear-gradient(135deg,rgba(240,120,16,.25),rgba(212,98,11,.15))',
            border:'1px solid rgba(240,120,16,.3)', display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:'18px',
          }}>🦙</div>
          <div>
            <div style={{ fontWeight:800, fontSize:'15px', color:'#e8edf5', lineHeight:1.15 }}>Policy</div>
            <div style={{ fontWeight:800, fontSize:'15px', color:'#f07810', lineHeight:1.15 }}>Ollama</div>
          </div>
        </div>
      </div>

      {/* New policy */}
      <div style={{ padding:'12px 12px 8px' }}>
        <button className="btn-primary" style={{ width:'100%', justifyContent:'center', padding:'9px 16px' }}
          onClick={() => navigate('/')}>
          <Plus size={14} /> New Policy
        </button>
      </div>

      {/* Quick access */}
      <div style={{ padding:'8px 10px 4px' }}>
        <div style={{ fontSize:'10px', fontWeight:700, color:'#3a6baa', textTransform:'uppercase', letterSpacing:'0.1em', padding:'4px 8px 6px' }}>
          Quick Access
        </div>

        <NavLink to="/" end style={({ isActive }) => navStyle(isActive)}>
          <LayoutDashboard size={14} /> Dashboard
        </NavLink>

        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} style={({ isActive }) => navStyle(isActive)}>
            <Icon size={14} /> {label}
          </NavLink>
        ))}
      </div>

      <div style={{ flex:1 }} />

      {/* Ollama status */}
      <div style={{ padding:'12px', borderTop:'1px solid rgba(46,84,144,0.25)' }}>
        <div style={{
          background:'rgba(7,14,29,0.6)', borderRadius:'10px',
          border:'1px solid rgba(46,84,144,0.3)', padding:'10px 12px',
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:'7px', marginBottom:'4px' }}>
            <div className={dotClass} />
            <span style={{ fontSize:'11.5px', fontWeight:600, color:'#94a3b8' }}>
              Local LLM: {labelText}
            </span>
          </div>
          {ollamaStatus?.default_model && (
            <div style={{ display:'flex', alignItems:'center', gap:'5px' }}>
              <Cpu size={10} style={{ color:'#3a6baa' }} />
              <span style={{ fontSize:'10.5px', color:'#3a6baa', fontFamily:'var(--font-mono)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                {ollamaStatus.default_model}
              </span>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
