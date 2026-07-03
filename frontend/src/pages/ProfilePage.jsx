import { useState } from 'react'
import { User, Mail, Building, Save, CheckCircle2, Camera, Shield, Key, LogOut } from 'lucide-react'

const AVATAR_COLORS = [
  'linear-gradient(135deg,#f07810,#d4620b)',
  'linear-gradient(135deg,#4f8ef7,#2563eb)',
  'linear-gradient(135deg,#34d399,#059669)',
  'linear-gradient(135deg,#a78bfa,#7c3aed)',
  'linear-gradient(135deg,#f472b6,#db2777)',
]

export default function ProfilePage() {
  const DEFAULT_PROFILE = { name: 'John Smith', email: 'john@example.com', company: '', role: 'Developer', avatarColor: 0 }
  const [profile, setProfile] = useState(() => {
    try { return JSON.parse(localStorage.getItem('policy_profile') || 'null') || DEFAULT_PROFILE } catch { return DEFAULT_PROFILE }
  })

  const [saved, setSaved] = useState(false)
  const [tab, setTab] = useState('profile')

  const update = (key, val) => setProfile(p => ({ ...p, [key]: val }))

  const handleSave = () => {
    localStorage.setItem('policy_profile', JSON.stringify(profile))
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const initials = profile.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-slate-100">Profile</h1>
        <p className="text-slate-400 text-sm mt-0.5">Manage your account and preferences.</p>
      </div>

      {/* Avatar section */}
      <div className="card p-6 mb-5">
        <div className="flex items-center gap-5">
          <div style={{ position:'relative', flexShrink:0 }}>
            <div style={{
              width:'72px', height:'72px', borderRadius:'50%',
              background: AVATAR_COLORS[profile.avatarColor],
              display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:'24px', fontWeight:800, color:'white',
            }}>{initials}</div>
          </div>
          <div style={{ flex:1 }}>
            <h2 className="font-bold text-slate-100 text-base">{profile.name}</h2>
            <p className="text-slate-500 text-sm">{profile.email}</p>
            <div className="flex gap-2 mt-3">
              {AVATAR_COLORS.map((color, i) => (
                <button key={i} onClick={() => update('avatarColor', i)}
                  style={{
                    width:'22px', height:'22px', borderRadius:'50%', background: color,
                    border: profile.avatarColor === i ? '2px solid white' : '2px solid transparent',
                    cursor:'pointer', transition:'all .15s',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', background:'rgba(13,30,58,.8)', border:'1px solid rgba(46,84,144,.3)', borderRadius:'12px', padding:'4px', gap:'2px', marginBottom:'20px' }}>
        {[['profile','Profile'], ['security','Security']].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} style={{
            flex:1, padding:'7px', borderRadius:'8px', fontSize:'13px', fontWeight:600,
            border:'none', cursor:'pointer', transition:'all .14s',
            background: tab===key ? 'rgba(30,61,110,.8)' : 'transparent',
            color: tab===key ? '#e8edf5' : '#7a94bb',
          }}>{label}</button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="card p-6 space-y-5">
          <div>
            <label className="label-text flex items-center gap-2"><User size={13} /> Full Name</label>
            <input className="input-field" value={profile.name} onChange={e => update('name', e.target.value)} placeholder="Your full name" />
          </div>
          <div>
            <label className="label-text flex items-center gap-2"><Mail size={13} /> Email Address</label>
            <input className="input-field" type="email" value={profile.email} onChange={e => update('email', e.target.value)} placeholder="your@email.com" />
          </div>
          <div>
            <label className="label-text flex items-center gap-2"><Building size={13} /> Company / Organization</label>
            <input className="input-field" value={profile.company} onChange={e => update('company', e.target.value)} placeholder="Acme Inc." />
          </div>
          <div>
            <label className="label-text">Role</label>
            <select className="input-field" value={profile.role} onChange={e => update('role', e.target.value)}>
              {['Developer', 'Legal', 'Product Manager', 'Founder', 'Other'].map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div className="flex items-center justify-between pt-2">
            {saved && <div className="flex items-center gap-2 text-emerald-400 text-sm"><CheckCircle2 size={14} /> Saved</div>}
            <button onClick={handleSave} className="btn-primary flex items-center gap-2 text-sm ml-auto"><Save size={14} /> Save Profile</button>
          </div>
        </div>
      )}

      {tab === 'security' && (
        <div className="card p-6 space-y-4">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-navy-900/40 border border-navy-700/30">
            <Shield size={18} className="text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-200 text-sm">Local Application</p>
              <p className="text-slate-500 text-xs mt-1">Policy Ollama runs entirely offline on your machine. No cloud accounts, no passwords, no data leaves your device.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4 rounded-xl bg-navy-900/40 border border-navy-700/30">
            <Key size={18} className="text-accent-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-200 text-sm">Data Storage</p>
              <p className="text-slate-500 text-xs mt-1">All generated policies are stored locally in the <code className="font-mono text-accent-400">backend/projects/</code> folder. You have full control.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4 rounded-xl bg-navy-900/40 border border-navy-700/30">
            <LogOut size={18} className="text-slate-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-200 text-sm">Reset Profile</p>
              <p className="text-slate-500 text-xs mt-1 mb-3">Clear all locally stored profile data.</p>
              <button onClick={() => { localStorage.removeItem('policy_profile'); window.location.reload() }}
                className="btn-secondary text-xs" style={{ color:'#f87171', borderColor:'rgba(248,113,113,.25)' }}>
                Reset Profile Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
