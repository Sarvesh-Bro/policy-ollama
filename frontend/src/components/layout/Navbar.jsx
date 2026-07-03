import { NavLink, useNavigate } from 'react-router-dom'
import { Bell, HelpCircle, ChevronDown, Wand2 } from 'lucide-react'
import { useState, useEffect } from 'react'

const LINKS = [
  { to:'/',          label:'Template Library', end:true },
  { to:'/projects',  label:'Saved Policies' },
  { to:'/assistant', label:'AI Assistant', accent: true },
  { to:'/settings',  label:'Settings' },
]

export default function Navbar() {
  const navigate = useNavigate()
  const [showProfile, setShowProfile] = useState(false)
  const [profile, setProfile] = useState({ name:'John Smith', avatarColor:0 })
  const [unreadCount] = useState(2)

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('policy_profile') || 'null')
      if (saved) setProfile(saved)
    } catch {}
  }, [])

  const initials = profile.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  const AVATAR_COLORS = [
    'linear-gradient(135deg,#f07810,#d4620b)',
    'linear-gradient(135deg,#4f8ef7,#2563eb)',
    'linear-gradient(135deg,#34d399,#059669)',
    'linear-gradient(135deg,#a78bfa,#7c3aed)',
    'linear-gradient(135deg,#f472b6,#db2777)',
  ]

  return (
    <header style={{
      height:'54px', display:'flex', alignItems:'center', justifyContent:'space-between',
      padding:'0 20px', borderBottom:'1px solid rgba(46,84,144,0.3)',
      background:'rgba(7,14,29,0.8)', backdropFilter:'blur(12px)', flexShrink:0,
    }}>
      <nav style={{ display:'flex', gap:'2px' }}>
        {LINKS.map(({ to, label, end, accent }) => (
          <NavLink key={to} to={to} end={end} style={({ isActive }) => ({
            padding:'5px 14px', borderRadius:'8px', fontSize:'13px',
            fontWeight: isActive ? 600 : 400,
            color: accent ? (isActive ? '#fff' : '#f07810') : (isActive ? '#e8edf5' : '#7a94bb'),
            background: isActive ? (accent ? 'linear-gradient(135deg,#f07810,#d4620b)' : 'rgba(30,61,110,0.55)') : 'transparent',
            border:`1px solid ${isActive ? (accent ? 'transparent' : 'rgba(46,84,144,0.45)') : 'transparent'}`,
            textDecoration:'none', transition:'all .14s',
            boxShadow: isActive && accent ? '0 2px 12px rgba(240,120,16,.3)' : 'none',
            display:'flex', alignItems:'center', gap:'5px',
          })}>
            {accent && <Wand2 size={12} />}
            {label}
          </NavLink>
        ))}
      </nav>

      <div style={{ display:'flex', alignItems:'center', gap:'4px', position:'relative' }}>
        <button className="btn-ghost" style={{ padding:'6px' }} title="Help"><HelpCircle size={16} /></button>
        <button className="btn-ghost" style={{ padding:'6px', position:'relative' }} onClick={() => navigate('/notifications')} title="Notifications">
          <Bell size={16} />
          {unreadCount > 0 && <span style={{ position:'absolute', top:'3px', right:'3px', width:'8px', height:'8px', borderRadius:'50%', background:'#f07810', border:'1.5px solid rgba(7,14,29,0.8)' }} />}
        </button>
        <div style={{ width:'1px', height:'20px', background:'rgba(46,84,144,0.35)', margin:'0 6px' }} />
        <div style={{ position:'relative' }}>
          <button onClick={() => setShowProfile(v => !v)} style={{ display:'flex', alignItems:'center', gap:'8px', background:'none', border:'none', cursor:'pointer', padding:'4px 6px', borderRadius:'8px', transition:'background .14s' }}
            onMouseEnter={e => e.currentTarget.style.background='rgba(46,84,144,0.2)'}
            onMouseLeave={e => e.currentTarget.style.background='none'}>
            <div style={{ width:'30px', height:'30px', borderRadius:'50%', background:AVATAR_COLORS[profile.avatarColor||0], display:'flex', alignItems:'center', justifyContent:'center', fontSize:'11px', fontWeight:800, color:'white' }}>{initials}</div>
            <span style={{ fontSize:'13px', fontWeight:500, color:'#94a3b8' }}>{profile.name}</span>
            <ChevronDown size={13} style={{ color:'#4b6286', transform:showProfile?'rotate(180deg)':'none', transition:'transform .15s' }} />
          </button>
          {showProfile && (
            <div style={{ position:'absolute', top:'calc(100% + 8px)', right:0, minWidth:'180px', background:'rgba(13,30,58,0.98)', border:'1px solid rgba(46,84,144,0.4)', borderRadius:'12px', overflow:'hidden', zIndex:999, boxShadow:'0 8px 32px rgba(0,0,0,0.5)' }} onClick={() => setShowProfile(false)}>
              <div style={{ padding:'12px 14px', borderBottom:'1px solid rgba(46,84,144,0.25)' }}>
                <p style={{ fontSize:'12px', fontWeight:600, color:'#e8edf5' }}>{profile.name}</p>
                <p style={{ fontSize:'11px', color:'#4b6286', marginTop:'2px' }}>Local Account</p>
              </div>
              {[{label:'Edit Profile',path:'/profile'},{label:'Notifications',path:'/notifications'},{label:'Settings',path:'/settings'}].map(item => (
                <button key={item.path} onClick={() => navigate(item.path)} style={{ width:'100%', display:'block', padding:'9px 14px', background:'none', border:'none', textAlign:'left', fontSize:'13px', color:'#94a3b8', cursor:'pointer', transition:'all .12s' }}
                  onMouseEnter={e => { e.currentTarget.style.background='rgba(46,84,144,0.3)'; e.currentTarget.style.color='#e8edf5' }}
                  onMouseLeave={e => { e.currentTarget.style.background='none'; e.currentTarget.style.color='#94a3b8' }}>
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
