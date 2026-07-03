import { create } from 'zustand'

export const useAppStore = create((set, get) => ({
  // ── Ollama status ──────────────────────────────────────────
  ollamaStatus: null,
  setOllamaStatus: (s) => set({ ollamaStatus: s }),

  // ── Projects ──────────────────────────────────────────────
  projects: [],
  setProjects: (p) => set({ projects: p }),

  // ── Active workflow ───────────────────────────────────────
  activeProject: null,
  activePolicyType: null,
  activeAnswers: {},
  activeTone: 'formal',
  activeLength: 'medium',

  setWorkflow: (project, policyType) => set({
    activeProject: project,
    activePolicyType: policyType,
    activeAnswers: {},
    generatedSections: {},
    streamText: '',
    generationPhase: 'idle',
  }),

  setAnswers:  (a) => set({ activeAnswers: a }),
  setTone:     (t) => set({ activeTone: t }),
  setLength:   (l) => set({ activeLength: l }),

  // ── Generation state ──────────────────────────────────────
  generationPhase: 'idle',   // idle | generating | complete | error
  currentSection: null,
  currentSectionLabel: '',
  sectionProgress: [],       // [{section, label, status: pending|generating|done|error}]
  streamText: '',
  generatedSections: {},     // {section: fullText}
  generationError: null,

  startGeneration: (sections) => set({
    generationPhase: 'generating',
    currentSection: null,
    streamText: '',
    generatedSections: {},
    generationError: null,
    sectionProgress: sections.map(s => ({ section: s.section || s, label: s.label || s, status: 'pending' })),
  }),

  setCurrentSection: (section, label) => set((state) => ({
    currentSection: section,
    currentSectionLabel: label,
    streamText: '',
    sectionProgress: state.sectionProgress.map(s =>
      s.section === section ? { ...s, status: 'generating' } : s
    ),
  })),

  appendToken: (token) => set((state) => ({ streamText: state.streamText + token })),

  completeSection: (section, content, hasError = false) => set((state) => ({
    generatedSections: { ...state.generatedSections, [section]: content },
    sectionProgress: state.sectionProgress.map(s =>
      s.section === section ? { ...s, status: hasError ? 'error' : 'done' } : s
    ),
  })),

  setGenerationDone: () => set({ generationPhase: 'complete', currentSection: null }),
  setGenerationError: (err) => set({ generationPhase: 'error', generationError: err }),
}))
