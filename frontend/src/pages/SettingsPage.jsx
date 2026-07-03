import { useState, useEffect } from 'react'
import { getOllamaStatus, pullModel, getLogs } from '../services/api'
import { useAppStore } from '../store/appStore'
import {
  RefreshCw, Download, Server, CheckCircle2, AlertTriangle,
  Loader2, Activity, ChevronDown, ChevronUp, Cpu, HardDrive, Zap
} from 'lucide-react'

export default function SettingsPage() {
  const setOllamaStatus  = useAppStore(s => s.setOllamaStatus)
  const ollamaStatus     = useAppStore(s => s.ollamaStatus)
  const [logs, setLogs]  = useState([])
  const [logsExpanded, setLogsExpanded] = useState(true)
  const [pulling, setPulling]   = useState(false)
  const [pullResult, setPullResult] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [customModel, setCustomModel] = useState('')
  const [showModelInput, setShowModelInput] = useState(false)

  useEffect(() => {
    refreshStatus()
    getLogs().then(d => setLogs(d.logs || [])).catch(() => {})
  }, [])

  const refreshStatus = async () => {
    setRefreshing(true)
    try {
      const s = await getOllamaStatus()
      setOllamaStatus(s)
    } finally {
      setRefreshing(false)
    }
  }

  const handlePull = async (modelName) => {
    setPulling(true)
    setPullResult(null)
    try {
      const r = await pullModel(modelName || undefined)
      setPullResult(r)
      await refreshStatus()
    } finally {
      setPulling(false)
    }
  }

  return (
    <div style={{ maxWidth:'680px', margin:'0 auto', padding:'36px 24px' }} className="animate-fade-in">

      {/* Page header */}
      <div style={{ marginBottom:'32px' }}>
        <h1 style={{ fontSize:'24px', fontWeight:800, color:'#e8edf5', marginBottom:'6px' }}>Settings</h1>
        <p style={{ fontSize:'13.5px', color:'#4b6286' }}>Manage Ollama and system configuration.</p>
      </div>

      {/* ── Ollama Status Card ── */}
      <div className="card" style={{ padding:'24px', marginBottom:'20px' }}>

        {/* Card header */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'20px' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'14px' }}>
            <div style={{
              width:'44px', height:'44px', borderRadius:'12px',
              background:'rgba(13,30,58,0.8)', border:'1px solid rgba(46,84,144,0.4)',
              display:'flex', alignItems:'center', justifyContent:'center',
            }}>
              <Server size={20} style={{ color:'#5888c3' }} />
            </div>
            <div>
              <h2 style={{ fontSize:'15px', fontWeight:700, color:'#e8edf5', marginBottom:'2px' }}>Ollama Status</h2>
              <p style={{ fontSize:'12px', color:'#4b6286' }}>Local LLM runtime</p>
            </div>
          </div>
          <button
            onClick={refreshStatus}
            disabled={refreshing}
            style={{
              display:'flex', alignItems:'center', gap:'6px',
              padding:'7px 13px', borderRadius:'8px', fontSize:'12px', fontWeight:600,
              background:'rgba(46,84,144,0.2)', border:'1px solid rgba(46,84,144,0.35)',
              color:'#7a94bb', cursor:'pointer', transition:'all .15s',
            }}
            onMouseEnter={e => e.currentTarget.style.color='#e8edf5'}
            onMouseLeave={e => e.currentTarget.style.color='#7a94bb'}
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* Status grid */}
        {ollamaStatus && (
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px', marginBottom:'16px' }}>
            <StatusTile label="Installation" value={ollamaStatus.installed ? 'Installed' : 'Not Found'} ok={ollamaStatus.installed} icon={<HardDrive size={14} />} />
            <StatusTile label="Runtime" value={ollamaStatus.running ? 'Running' : 'Stopped'} ok={ollamaStatus.running} icon={<Zap size={14} />} />
            <StatusTile label="Model Ready" value={ollamaStatus.model_ready ? 'Yes' : 'Missing'} ok={ollamaStatus.model_ready} icon={<CheckCircle2 size={14} />} />
            <StatusTile label="Default Model" value={ollamaStatus.default_model || '—'} ok mono icon={<Cpu size={14} />} />
          </div>
        )}

        {/* Models list */}
        {ollamaStatus?.models?.length > 0 && (
          <div style={{ padding:'14px 16px', background:'rgba(7,14,29,0.5)', borderRadius:'10px', border:'1px solid rgba(46,84,144,0.25)', marginBottom:'16px' }}>
            <p style={{ fontSize:'11px', fontWeight:700, color:'#4b6286', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:'10px' }}>
              Available Models
            </p>
            <div style={{ display:'flex', flexWrap:'wrap', gap:'8px' }}>
              {ollamaStatus.models.map(m => (
                <span key={m} style={{
                  padding:'4px 10px', borderRadius:'8px',
                  background:'rgba(46,84,144,0.2)', border:'1px solid rgba(46,84,144,0.35)',
                  fontSize:'12px', fontFamily:'var(--font-mono)', color:'#94a3b8',
                }}>{m}</span>
              ))}
            </div>
          </div>
        )}

        {/* Pull model section */}
        <div style={{ borderTop:'1px solid rgba(46,84,144,0.2)', paddingTop:'16px' }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'10px' }}>
            <p style={{ fontSize:'13px', fontWeight:600, color:'#94a3b8' }}>Pull a Model</p>
            <button
              onClick={() => setShowModelInput(v => !v)}
              style={{ fontSize:'11px', color:'#4b6286', background:'none', border:'none', cursor:'pointer' }}
            >
              {showModelInput ? 'Hide' : 'Custom model name'}
            </button>
          </div>

          {showModelInput && (
            <div style={{ display:'flex', gap:'8px', marginBottom:'10px' }}>
              <input
                className="input-field"
                placeholder="e.g. llama3, mistral:7b, phi3..."
                value={customModel}
                onChange={e => setCustomModel(e.target.value)}
                style={{ flex:1 }}
              />
            </div>
          )}

          <div style={{ display:'flex', gap:'8px', flexWrap:'wrap' }}>
            {['qwen2.5:7b', 'llama3:latest', 'mistral:latest'].map(m => (
              <button
                key={m}
                onClick={() => handlePull(m)}
                disabled={pulling || !ollamaStatus?.running}
                style={{
                  display:'flex', alignItems:'center', gap:'6px',
                  padding:'7px 13px', borderRadius:'8px', fontSize:'12px', fontWeight:600,
                  background:'rgba(240,120,16,0.08)', border:'1px solid rgba(240,120,16,0.2)',
                  color:'#f07810', cursor:'pointer', transition:'all .15s',
                  opacity: (!ollamaStatus?.running || pulling) ? 0.4 : 1,
                }}
                onMouseEnter={e => { if (ollamaStatus?.running && !pulling) e.currentTarget.style.background='rgba(240,120,16,0.15)' }}
                onMouseLeave={e => e.currentTarget.style.background='rgba(240,120,16,0.08)'}
              >
                {pulling ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                {m}
              </button>
            ))}
            {showModelInput && customModel.trim() && (
              <button
                onClick={() => handlePull(customModel.trim())}
                disabled={pulling || !ollamaStatus?.running}
                className="btn-primary text-xs"
                style={{ padding:'7px 14px' }}
              >
                {pulling ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                Pull {customModel.trim()}
              </button>
            )}
          </div>

          {!ollamaStatus?.running && (
            <p style={{ fontSize:'12px', color:'#fbbf24', marginTop:'10px' }}>
              ⚠ Start Ollama first: <code style={{ fontFamily:'var(--font-mono)', fontSize:'11px' }}>ollama serve</code>
            </p>
          )}
          {pullResult && (
            <p style={{ fontSize:'12px', marginTop:'10px', color: pullResult.success ? '#34d399' : '#f87171' }}>
              {pullResult.success ? '✓' : '✗'} {pullResult.message}
            </p>
          )}
        </div>
      </div>

      {/* ── Recent Activity Card ── */}
      <div className="card" style={{ overflow:'hidden' }}>
        <button
          onClick={() => setLogsExpanded(v => !v)}
          style={{
            width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between',
            padding:'18px 24px', background:'transparent', border:'none', cursor:'pointer',
          }}
        >
          <div style={{ display:'flex', alignItems:'center', gap:'12px' }}>
            <div style={{
              width:'36px', height:'36px', borderRadius:'10px',
              background:'rgba(13,30,58,0.8)', border:'1px solid rgba(46,84,144,0.4)',
              display:'flex', alignItems:'center', justifyContent:'center',
            }}>
              <Activity size={16} style={{ color:'#5888c3' }} />
            </div>
            <div style={{ textAlign:'left' }}>
              <h2 style={{ fontSize:'14px', fontWeight:700, color:'#e8edf5' }}>Recent Activity</h2>
              <p style={{ fontSize:'11.5px', color:'#4b6286' }}>{logs.length} log entries</p>
            </div>
          </div>
          {logsExpanded
            ? <ChevronUp size={15} style={{ color:'#4b6286' }} />
            : <ChevronDown size={15} style={{ color:'#4b6286' }} />}
        </button>

        {logsExpanded && (
          <div style={{ borderTop:'1px solid rgba(46,84,144,0.2)', padding:'0 24px 24px' }}>
            <div style={{
              background:'rgba(4,8,16,0.7)', borderRadius:'10px',
              border:'1px solid rgba(46,84,144,0.25)',
              padding:'14px 16px', height:'220px', overflowY:'auto',
              fontFamily:'var(--font-mono)', fontSize:'11.5px', lineHeight:'1.7',
            }}>
              {logs.length === 0 && <span style={{ color:'#3a6baa' }}>No logs yet.</span>}
              {logs.map((line, i) => (
                <div key={i} style={{
                  color: line.includes('ERROR') ? '#f87171'
                       : line.includes('completed') || line.includes('complete') ? '#34d399'
                       : line.includes('WARNING') ? '#fbbf24'
                       : '#4b6286',
                  paddingBottom:'1px',
                }}>
                  {line}
                </div>
              ))}
            </div>
            <button
              onClick={() => getLogs().then(d => setLogs(d.logs || [])).catch(() => {})}
              style={{
                marginTop:'10px', fontSize:'11.5px', color:'#4b6286',
                background:'none', border:'none', cursor:'pointer',
              }}
              onMouseEnter={e => e.currentTarget.style.color='#94a3b8'}
              onMouseLeave={e => e.currentTarget.style.color='#4b6286'}
            >
              ↻ Refresh logs
            </button>
          </div>
        )}
      </div>

    </div>
  )
}

function StatusTile({ label, value, ok, mono, icon }) {
  return (
    <div style={{
      display:'flex', alignItems:'center', justifyContent:'space-between',
      padding:'12px 16px', borderRadius:'10px',
      background:'rgba(7,14,29,0.6)', border:'1px solid rgba(46,84,144,0.25)',
    }}>
      <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
        <span style={{ color:'#3a6baa' }}>{icon}</span>
        <span style={{ fontSize:'12px', color:'#4b6286' }}>{label}</span>
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:'6px' }}>
        {ok !== undefined && (
          ok
            ? <CheckCircle2 size={12} style={{ color:'#34d399' }} />
            : <AlertTriangle size={12} style={{ color:'#fbbf24' }} />
        )}
        <span style={{
          fontSize:'12px', fontWeight:600,
          fontFamily: mono ? 'var(--font-mono)' : 'inherit',
          color: ok === false ? '#fbbf24' : '#94a3b8',
        }}>
          {value}
        </span>
      </div>
    </div>
  )
}
