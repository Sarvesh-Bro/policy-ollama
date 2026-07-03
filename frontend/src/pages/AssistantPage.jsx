import { useState, useRef, useCallback, useEffect } from 'react'
import {
  Upload, Wand2, FileText, CheckCircle2, AlertCircle, Loader2,
  Copy, Download, X, Sparkles, FileCode, Globe, Cpu, Eye, Code2,
} from 'lucide-react'
import { processDocumentStream, getOllamaStatus } from '../services/api'

// ── Constants ────────────────────────────────────────────────────────────────

const MODES = [
  { id: 'correct',    label: 'Correct',     icon: '✏️', desc: 'Fix grammar, spelling & formatting' },
  { id: 'improve',    label: 'Improve',     icon: '⬆️', desc: 'Enhance clarity & professionalism' },
  { id: 'format',     label: 'Format',      icon: '📐', desc: 'Add structure, headings & bold terms' },
  { id: 'compliance', label: 'Compliance',  icon: '⚖️', desc: 'Fill gaps & flag legal risks' },
  { id: 'all',        label: 'Full Polish', icon: '✨', desc: 'All of the above in one pass' },
]

const TONES = [
  { value: 'formal',       label: 'Formal Legal' },
  { value: 'simplified',   label: 'Plain English' },
  { value: 'strict_legal', label: 'Strict Legal' },
]

const OUTPUT_FORMATS = [
  {
    id:     'docx',
    label:  'Word Document',
    ext:    'docx',
    icon:   FileText,
    color:  '#60a5fa',
    border: 'rgba(96,165,250,.4)',
    bg:     'rgba(96,165,250,.06)',
    desc:   'Editable .docx · Microsoft Word / Google Docs',
  },
  {
    id:     'html',
    label:  'HTML File',
    ext:    'html',
    icon:   Globe,
    color:  '#34d399',
    border: 'rgba(52,211,153,.4)',
    bg:     'rgba(52,211,153,.06)',
    desc:   'Web-ready · embed directly on your site',
  },
  {
    id:     'txt',
    label:  'Plain Text',
    ext:    'txt',
    icon:   FileCode,
    color:  '#94a3b8',
    border: 'rgba(148,163,184,.35)',
    bg:     'rgba(148,163,184,.05)',
    desc:   'Simple .txt · paste anywhere',
  },
  {
    id:     'pdf',
    label:  'PDF Document',
    ext:    'pdf',
    icon:   FileText,
    color:  '#f87171',
    border: 'rgba(248,113,113,.4)',
    bg:     'rgba(248,113,113,.06)',
    desc:   'Print-ready · fixed layout',
  },
]

// ── Helpers ───────────────────────────────────────────────────────────────────

function blobDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a   = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

/**
 * Detect whether the LLM output is an HTML document.
 * The LLM sometimes prepends "- --" or whitespace before the doctype.
 */
function isHtmlContent(text) {
  const clean = (text || '').replace(/^[\s\-]+/, '').trim()
  return (
    clean.startsWith('<!DOCTYPE') ||
    clean.startsWith('<html')     ||
    (clean.includes('<body') && clean.includes('<head'))
  )
}

/**
 * Strip leading LLM garbage ("- --") and markdown ** leakage from HTML.
 */
function sanitizeHtml(text) {
  let t = (text || '').replace(/^[\s\-]+/, '').trim()
  t = t.replace(/\*\*/g, '')
  return t
}

function buildHtmlDoc(text, title) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${title}</title>
<style>
  body { font-family: Georgia, serif; max-width: 860px; margin: 48px auto; padding: 0 24px; color: #1a1d27; line-height: 1.8; font-size: 15px; }
  h1   { font-size: 26px; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 24px; }
  pre  { white-space: pre-wrap; font-family: inherit; }
</style>
</head>
<body><h1>${title}</h1><pre>${text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</pre></body>
</html>`
}

// ── Component ────────────────────────────────────────────────────────────────

export default function AssistantPage() {
  const [file,        setFile]        = useState(null)
  const [instruction, setInstruction] = useState('')
  const [mode,        setMode]        = useState('correct')
  const [tone,        setTone]        = useState('formal')
  const [outputFmt,   setOutputFmt]   = useState('docx')
  const [streaming,   setStreaming]   = useState(false)
  const [streamText,  setStreamText]  = useState('')
  const [finalText,   setFinalText]   = useState('')
  const [error,       setError]       = useState(null)
  const [copied,      setCopied]      = useState(false)
  const [dragOver,    setDragOver]    = useState(false)
  const [modelName,   setModelName]   = useState(null)
  const [viewTab,     setViewTab]     = useState('preview') // 'preview' | 'source'

  const fileRef   = useRef(null)
  const streamRef = useRef(null)

  useEffect(() => {
    getOllamaStatus()
      .then(s => {
        const name =
          s?.model ||
          (Array.isArray(s?.models) && s.models[0]?.name) ||
          'qwen2.5:7b'
        setModelName(name)
      })
      .catch(() => setModelName('qwen2.5:7b'))
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) setFile(f)
  }, [])

  const handleProcess = async () => {
    if (!file)               return setError('Please upload a document first.')
    if (!instruction.trim()) return setError('Please enter an instruction.')
    setError(null)
    setStreaming(true)
    setStreamText('')
    setFinalText('')
    setViewTab('preview')

    await processDocumentStream(
      file, instruction, mode, tone,
      (token) => {
        setStreamText(t => t + token)
        if (streamRef.current)
          streamRef.current.scrollTop = streamRef.current.scrollHeight
      },
      (full) => { setFinalText(full); setStreaming(false) },
      (err)  => { setError(err);      setStreaming(false) },
    )
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(finalText || streamText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownload = async () => {
    const raw      = finalText || streamText
    const baseName = file?.name?.replace(/\.[^.]+$/, '') || 'document'
    const fmt      = OUTPUT_FORMATS.find(f => f.id === outputFmt)

    if (outputFmt === 'txt') {
      blobDownload(new Blob([raw], { type: 'text/plain' }), `${baseName}.txt`)
      return
    }
    if (outputFmt === 'html') {
      const htmlContent = isHtmlContent(raw) ? sanitizeHtml(raw) : buildHtmlDoc(raw, baseName)
      blobDownload(new Blob([htmlContent], { type: 'text/html' }), `${baseName}.html`)
      return
    }
    if (outputFmt === 'docx') {
      // Call backend to produce a real valid .docx file
      try {
        const res = await fetch('http://localhost:8000/api/assistant/download/docx', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: raw, filename: baseName }),
        })
        if (!res.ok) throw new Error('DOCX generation failed on server')
        const blob = await res.blob()
        blobDownload(blob, `${baseName}.docx`)
      } catch (e) {
        setError('Could not generate DOCX: ' + e.message)
      }
      return
    }
    // pdf — save as HTML for browser print-to-PDF
    const htmlContent = isHtmlContent(raw) ? sanitizeHtml(raw) : buildHtmlDoc(raw, baseName)
    blobDownload(new Blob([htmlContent], { type: 'text/html' }), `${baseName}.html`)
  }

  const outputText = streamText || finalText
  const activeFmt  = OUTPUT_FORMATS.find(f => f.id === outputFmt)

  // Determine if the output is HTML so we can render it properly
  const outputIsHtml   = isHtmlContent(outputText)
  const cleanedHtml    = outputIsHtml ? sanitizeHtml(outputText) : ''
  // Only show preview/source toggle for HTML output
  const showViewToggle = outputIsHtml && !!outputText

  return (
    <div style={{ maxWidth: '1140px', margin: '0 auto', padding: '32px 24px' }} className="animate-fade-in">

      {/* Header */}
      <div style={{ marginBottom: '28px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#f07810', textTransform: 'uppercase', letterSpacing: '.1em', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Sparkles size={12} /> AI Document Assistant
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#e8edf5', marginBottom: '6px' }}>
            Process Any Legal Document
          </h1>
          <p style={{ fontSize: '13.5px', color: '#4b6286' }}>
            Upload a document, choose your output format, and let AI process it.
          </p>
        </div>
        <ModelBadge modelName={modelName} />
      </div>

      {/* ── Output Format Picker ── */}
      <div style={{ marginBottom: '20px' }}>
        <label style={labelStyle}>
          Output Format <span style={{ color: '#f07810' }}>*</span>
          <span style={{ color: '#3a6baa', fontWeight: 400, marginLeft: '8px', textTransform: 'none', letterSpacing: 0 }}>
            — Choose how your processed document will be downloaded
          </span>
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
          {OUTPUT_FORMATS.map(fmt => {
            const Icon   = fmt.icon
            const active = outputFmt === fmt.id
            return (
              <button
                key={fmt.id}
                onClick={() => setOutputFmt(fmt.id)}
                style={{
                  position:      'relative',
                  display:       'flex',
                  flexDirection: 'column',
                  alignItems:    'flex-start',
                  gap:           '6px',
                  padding:       '14px',
                  borderRadius:  '12px',
                  cursor:        'pointer',
                  textAlign:     'left',
                  border:        active ? `1.5px solid ${fmt.border}` : '1.5px solid rgba(46,84,144,.28)',
                  background:    active ? fmt.bg : 'rgba(13,30,58,.45)',
                  boxShadow:     active ? `0 0 0 3px ${fmt.color}18` : 'none',
                  transition:    'all .15s',
                }}
              >
                {active && (
                  <div style={{
                    position: 'absolute', top: '10px', right: '10px',
                    width: '18px', height: '18px', borderRadius: '50%',
                    background: fmt.color,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <CheckCircle2 size={11} color="#000" strokeWidth={3} />
                  </div>
                )}
                <Icon size={22} style={{ color: active ? fmt.color : '#4b6286' }} />
                <span style={{ fontSize: '13px', fontWeight: 700, color: active ? fmt.color : '#94a3b8' }}>
                  {fmt.label}
                </span>
                <span style={{ fontSize: '11px', color: active ? `${fmt.color}99` : '#3a5a80', lineHeight: 1.4 }}>
                  {fmt.desc}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── 2-col grid ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', alignItems: 'start' }}>

        {/* LEFT: inputs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {/* Upload zone */}
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
            style={{
              border:       `2px dashed ${dragOver ? '#f07810' : file ? 'rgba(52,211,153,.5)' : 'rgba(46,84,144,.4)'}`,
              borderRadius: '14px',
              padding:      '28px 20px',
              textAlign:    'center',
              cursor:       'pointer',
              background:   dragOver ? 'rgba(240,120,16,.05)' : file ? 'rgba(52,211,153,.04)' : 'rgba(13,30,58,.5)',
              transition:   'all .2s',
            }}
          >
            <input ref={fileRef} type="file" accept=".txt,.pdf,.docx,.html"
              style={{ display: 'none' }} onChange={e => setFile(e.target.files[0])} />
            {file ? (
              <div>
                <FileText size={28} style={{ color: '#34d399', margin: '0 auto 10px' }} />
                <p style={{ fontWeight: 700, color: '#e8edf5', fontSize: '14px' }}>{file.name}</p>
                <p style={{ fontSize: '12px', color: '#4b6286', marginTop: '4px' }}>
                  {(file.size / 1024).toFixed(1)} KB · Click to replace
                </p>
                <button onClick={e => { e.stopPropagation(); setFile(null) }}
                  style={{ marginTop: '10px', background: 'none', border: '1px solid rgba(248,113,113,.3)', color: '#f87171', fontSize: '11px', padding: '4px 10px', borderRadius: '6px', cursor: 'pointer' }}>
                  <X size={11} style={{ display: 'inline', marginRight: '4px' }} />Remove
                </button>
              </div>
            ) : (
              <div>
                <Upload size={28} style={{ color: '#3a6baa', margin: '0 auto 10px' }} />
                <p style={{ fontWeight: 600, color: '#94a3b8', fontSize: '14px' }}>Drop your document here</p>
                <p style={{ fontSize: '12px', color: '#4b6286', marginTop: '4px' }}>PDF · DOCX · TXT · HTML · up to 10 MB</p>
              </div>
            )}
          </div>

          {/* Mode selector */}
          <div>
            <label style={labelStyle}>Processing Mode</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {MODES.map(m => (
                <button key={m.id} onClick={() => setMode(m.id)} style={{
                  padding: '10px 12px', borderRadius: '10px', textAlign: 'left', cursor: 'pointer',
                  border:     mode === m.id ? '1px solid rgba(240,120,16,.55)' : '1px solid rgba(46,84,144,.35)',
                  background: mode === m.id ? 'rgba(240,120,16,.10)' : 'rgba(13,30,58,.5)',
                  transition: 'all .14s',
                }}>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: mode === m.id ? '#f5c050' : '#94a3b8', marginBottom: '2px' }}>
                    <span style={{ marginRight: '6px' }}>{m.icon}</span>{m.label}
                  </div>
                  <div style={{ fontSize: '11px', color: mode === m.id ? 'rgba(245,192,80,.65)' : '#4b6286' }}>{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Tone */}
          <div>
            <label style={labelStyle}>Output Tone</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              {TONES.map(t => (
                <button key={t.value} onClick={() => setTone(t.value)} style={{
                  flex: 1, padding: '8px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 600,
                  border:     tone === t.value ? '1px solid rgba(240,120,16,.5)' : '1px solid rgba(46,84,144,.35)',
                  background: tone === t.value ? 'rgba(240,120,16,.10)' : 'rgba(13,30,58,.5)',
                  color:      tone === t.value ? '#f5c050' : '#7a94bb',
                  transition: 'all .14s',
                }}>{t.label}</button>
              ))}
            </div>
          </div>

          {/* Instruction */}
          <div>
            <label style={labelStyle}>
              Your Instruction <span style={{ color: '#f07810' }}>*</span>
            </label>
            <textarea
              className="input-field"
              rows={5}
              placeholder={'Describe exactly what you want done.\n\nExamples:\n• "Add GDPR compliance clauses throughout"\n• "Make this suitable for a fintech startup"\n• "Simplify all legal jargon into plain English"\n• "Add a strong data breach notification section"'}
              value={instruction}
              onChange={e => setInstruction(e.target.value)}
              style={{ resize: 'vertical', lineHeight: '1.65', fontSize: '13px', fontFamily: 'inherit' }}
            />
            <p style={{ fontSize: '11px', color: '#3a6baa', marginTop: '5px' }}>
              ⚑ Your instruction is followed EXACTLY — it overrides all other processing rules.
            </p>
          </div>

          {error && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', borderRadius: '10px', background: 'rgba(248,113,113,.08)', border: '1px solid rgba(248,113,113,.2)', color: '#f87171', fontSize: '13px' }}>
              <AlertCircle size={14} /> {error}
            </div>
          )}

          <button
            onClick={handleProcess}
            disabled={streaming || !file || !instruction.trim()}
            className="btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '12px', fontSize: '14px', opacity: (!file || !instruction.trim()) ? 0.45 : 1 }}
          >
            {streaming
              ? <><Loader2 size={15} className="animate-spin" /> Processing with {modelName || '…'}…</>
              : <><Wand2 size={15} /> Process → {activeFmt?.label}</>}
          </button>
        </div>

        {/* RIGHT: output */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>

          <OutputFormatStrip fmt={activeFmt} modelName={modelName} />

          <div style={{
            borderRadius:  '14px',
            border:        `1px solid ${activeFmt ? activeFmt.border : 'rgba(46,84,144,.3)'}`,
            background:    'rgba(7,14,29,.6)',
            overflow:      'hidden',
            minHeight:     '460px',
            display:       'flex',
            flexDirection: 'column',
          }}>
            {/* Toolbar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid rgba(46,84,144,.25)', background: 'rgba(13,30,58,.5)', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
                {streaming && <><Loader2 size={12} className="animate-spin" style={{ color: '#f07810' }} /><span style={{ color: '#f07810', fontWeight: 600 }}>Processing…</span></>}
                {!streaming && outputText && <><CheckCircle2 size={12} style={{ color: '#34d399' }} /><span style={{ color: '#34d399', fontWeight: 600 }}>Complete · ready as {activeFmt?.label}</span></>}
                {!streaming && !outputText && <span style={{ color: '#3a6baa' }}>Output will appear here</span>}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {/* Preview / Source toggle — only for HTML output */}
                {showViewToggle && (
                  <div style={{ display: 'flex', background: 'rgba(13,30,58,.9)', border: '1px solid rgba(46,84,144,.35)', borderRadius: '7px', padding: '2px', gap: '2px' }}>
                    {[
                      { id: 'preview', icon: <Eye size={11} />,   label: 'Preview' },
                      { id: 'source',  icon: <Code2 size={11} />, label: 'Source'  },
                    ].map(tab => (
                      <button key={tab.id} onClick={() => setViewTab(tab.id)} style={{
                        display: 'flex', alignItems: 'center', gap: '4px',
                        padding: '4px 9px', borderRadius: '5px', fontSize: '11px', fontWeight: 600,
                        border: 'none', cursor: 'pointer', transition: 'all .12s',
                        background: viewTab === tab.id ? 'rgba(30,61,110,.9)' : 'transparent',
                        color:      viewTab === tab.id ? '#e8edf5' : '#7a94bb',
                      }}>{tab.icon}{tab.label}</button>
                    ))}
                  </div>
                )}

                {outputText && (
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button onClick={handleCopy} style={iconBtnStyle}>
                      {copied ? <CheckCircle2 size={11} /> : <Copy size={11} />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                    <button onClick={handleDownload} style={{
                      ...iconBtnStyle,
                      background: activeFmt ? activeFmt.bg    : 'rgba(240,120,16,.10)',
                      border:     `1px solid ${activeFmt ? activeFmt.border : 'rgba(240,120,16,.25)'}`,
                      color:      activeFmt ? activeFmt.color : '#f07810',
                    }}>
                      <Download size={11} /> Download .{activeFmt?.ext}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Content area */}
            {outputText ? (
              outputIsHtml && viewTab === 'preview' ? (
                // Rendered HTML in a sandboxed iframe — no raw code visible
                <iframe
                  srcDoc={cleanedHtml}
                  sandbox="allow-same-origin"
                  style={{ flex: 1, width: '100%', border: 'none', minHeight: '500px', background: '#fff' }}
                  title="Policy Preview"
                />
              ) : (
                // Source / plain-text view
                <div ref={streamRef} style={{
                  flex: 1, padding: '20px', overflowY: 'auto',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px', lineHeight: '1.75', color: '#b0c0d8',
                  whiteSpace: 'pre-wrap', maxHeight: '560px',
                }}>
                  {outputText}
                  {streaming && <span style={{ color: '#f07810', fontWeight: 'bold' }} className="animate-blink"> █</span>}
                </div>
              )
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', paddingTop: '80px' }}>
                <Wand2 size={36} style={{ marginBottom: '14px', opacity: 0.25, color: activeFmt?.color || '#4b6286' }} />
                <p style={{ fontWeight: 600, color: '#4b6286' }}>Ready to process</p>
                <p style={{ fontSize: '12px', marginTop: '4px', color: '#2d5490' }}>Upload a document and click Process</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────

function ModelBadge({ modelName }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', borderRadius: '10px', border: '1px solid rgba(240,120,16,.3)', background: 'rgba(240,120,16,.07)', flexShrink: 0 }}>
      <Cpu size={14} style={{ color: '#f07810' }} />
      <div>
        <div style={{ fontSize: '10px', color: '#f07810', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em' }}>Active Model</div>
        <div style={{ fontSize: '13px', fontWeight: 700, color: '#e8edf5', marginTop: '1px' }}>
          {modelName
            ? modelName
            : <span style={{ color: '#4b6286' }}><Loader2 size={10} className="animate-spin" style={{ display: 'inline', marginRight: '5px' }} />Loading…</span>
          }
        </div>
      </div>
    </div>
  )
}

function OutputFormatStrip({ fmt, modelName }) {
  if (!fmt) return null
  const Icon = fmt.icon
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderRadius: '10px', border: `1px solid ${fmt.border}`, background: fmt.bg }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Icon size={16} style={{ color: fmt.color }} />
        <span style={{ fontSize: '12px', fontWeight: 700, color: fmt.color }}>Output: {fmt.label}</span>
        <span style={{ fontSize: '11px', color: `${fmt.color}88` }}>.{fmt.ext}</span>
      </div>
      {modelName && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <Cpu size={11} style={{ color: '#4b6286' }} />
          <span style={{ fontSize: '11px', color: '#4b6286', fontFamily: 'Consolas, monospace' }}>{modelName}</span>
        </div>
      )}
    </div>
  )
}

// ── Style constants ───────────────────────────────────────────────────────────

const labelStyle = {
  fontSize: '11px', fontWeight: 700, color: '#4b6286',
  textTransform: 'uppercase', letterSpacing: '.08em',
  display: 'block', marginBottom: '8px',
}

const iconBtnStyle = {
  display: 'flex', alignItems: 'center', gap: '5px',
  padding: '5px 10px', borderRadius: '7px',
  background: 'rgba(46,84,144,.25)', border: '1px solid rgba(46,84,144,.35)',
  color: '#94a3b8', fontSize: '11px', fontWeight: 600, cursor: 'pointer', transition: 'all .14s',
}