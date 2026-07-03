import { useCallback, useRef } from 'react'
import { useAppStore } from '../store/appStore'

const BASE = 'http://localhost:8000/api'

export function useStream() {
  const abortRef = useRef(null)
  const store    = useAppStore()

  const generate = useCallback(async ({
    projectName, policyType, answers, tone, length, sections
  }) => {
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller

    try {
      const res = await fetch(`${BASE}/policy/generate`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          project_name: projectName,
          policy_type:  policyType,
          answers,
          tone,
          length,
          sections: sections || null,
        }),
        signal: controller.signal,
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: 'Generation failed' }))
        store.setGenerationError(err.detail || 'Generation failed')
        return
      }

      const reader  = res.body.getReader()
      const decoder = new TextDecoder()
      let   buffer  = ''
      // Track accumulated text per section
      const sectionTexts = {}

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const parts = buffer.split('\n\n')
        buffer = parts.pop() // keep incomplete chunk

        for (const part of parts) {
          if (!part.trim()) continue

          // Parse "event: TYPE\ndata: JSON"
          const eventMatch = part.match(/^event:\s*(\w+)\ndata:\s*(.+)$/s)
          if (!eventMatch) continue

          const [, eventType, rawData] = eventMatch
          let data
          try { data = JSON.parse(rawData) } catch { continue }

          switch (eventType) {
            case 'start':
              store.startGeneration(
                (data.sections || []).map((label, i) => ({
                  section: data.sections_keys?.[i] || label.toLowerCase().replace(/\s+/g, '_'),
                  label,
                }))
              )
              break

            case 'section_start':
              store.setCurrentSection(data.section, data.label)
              sectionTexts[data.section] = ''
              break

            case 'token':
              sectionTexts[data.section] = (sectionTexts[data.section] || '') + data.token
              store.appendToken(data.token)
              break

            case 'section_done':
              store.completeSection(data.section, sectionTexts[data.section] || '')
              break

            case 'merging':
              break

            case 'complete':
              store.setGenerationDone()
              break

            case 'error':
            case 'section_error':
              // Mark section as errored but still advance progress — generation continues
              store.completeSection(data.section, `[Error generating this section: ${data.error}]`, true)
              break
          }
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        store.setGenerationError(err.message)
      }
    }
  }, [store])

  const cancel = useCallback(() => {
    if (abortRef.current) abortRef.current.abort()
    store.setGenerationError('Cancelled')
  }, [store])

  return { generate, cancel }
}
