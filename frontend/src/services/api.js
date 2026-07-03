const BASE = 'http://localhost:8000/api'

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...opts.headers },
    ...opts,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || 'Request failed')
  }
  return res.json()
}

// ── Ollama ──────────────────────────────────────────────────
export const getOllamaStatus  = ()          => req('/ollama/status')
export const pullModel        = (model)     => req('/ollama/pull', { method:'POST', body: JSON.stringify({ model }) })

// ── Projects ────────────────────────────────────────────────
export const listProjects     = ()          => req('/projects')
export const createProject    = (data)      => req('/projects', { method:'POST', body: JSON.stringify(data) })
export const getProject       = (name)      => req(`/projects/${name}`)
export const deleteProject    = (name)      => req(`/projects/${name}`, { method:'DELETE' })
export const getPolicyOutput  = (name, pt)  => req(`/projects/${name}/output/${pt}`)

// ── MCQ ─────────────────────────────────────────────────────
export const getMCQQuestions  = (type)      => req(`/mcq/${type}`)
export const saveMCQAnswers   = (data)      => req('/mcq/save', { method:'POST', body: JSON.stringify(data) })
export const validateMCQ      = (data)      => req('/mcq/validate', { method:'POST', body: JSON.stringify(data) })

// ── Export ──────────────────────────────────────────────────
export const exportPolicy = async (projectName, policyType, format) => {
  const res = await fetch(`${BASE}/export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ project_name: projectName, policy_type: policyType, format }),
  })
  if (!res.ok) throw new Error('Export failed')
  const blob = await res.blob()
  const ext  = format === 'pdf' ? 'pdf' : format === 'docx' ? 'docx' : format === 'html' ? 'html' : 'txt'
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = `${policyType}_policy.${ext}`
  a.click()
  URL.revokeObjectURL(url)
}

// ── Logs ────────────────────────────────────────────────────
export const getLogs = (projectName) =>
  req(projectName ? `/logs/${projectName}` : '/logs')

// ── Health ──────────────────────────────────────────────────
export const getHealth = () => req('/health')

// ── AI Document Assistant ────────────────────────────────────────────────────
export const analyzePolicy = (projectName, policyType, answers) =>
  req('/policy/analyze', {
    method: 'POST',
    body: JSON.stringify({ project_name: projectName, policy_type: policyType, answers }),
  })

export async function processDocumentStream(file, instruction, mode, tone, onToken, onComplete, onError) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('instruction', instruction)
  formData.append('mode', mode)
  formData.append('tone', tone)
  try {
    const res = await fetch(`${BASE}/assistant/process`, { method: 'POST', body: formData })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Processing failed' }))
      onError(err.detail || 'Processing failed')
      return
    }
    const reader  = res.body.getReader()
    const decoder = new TextDecoder()
    let   buffer  = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const parts = buffer.split('\n\n')
      buffer = parts.pop()
      for (const part of parts) {
        if (!part.trim()) continue
        const m = part.match(/^event:\s*(\w+)\ndata:\s*(.+)$/s)
        if (!m) continue
        const [, eventType, rawData] = m
        try {
          const data = JSON.parse(rawData)
          if (eventType === 'token') onToken(data.token)
          if (eventType === 'complete') onComplete(data.text)
        } catch {}
      }
    }
  } catch (err) {
    onError(err.message)
  }
}
