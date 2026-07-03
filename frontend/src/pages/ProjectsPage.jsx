import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, FolderOpen, Clock, CheckCircle2, AlertTriangle, Loader2, Trash2, X, AlertCircle, Star, Archive } from 'lucide-react'
import { listProjects, deleteProject } from '../services/api'

export default function ProjectsPage() {
  const navigate = useNavigate()
  const [projects, setProjects]       = useState([])
  const [loading, setLoading]         = useState(true)
  const [deleting, setDeleting]       = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem('policy_favorites') || '[]') } catch { return [] }
  })
  const [archived, setArchived] = useState(() => {
    try { return JSON.parse(localStorage.getItem('policy_archived') || '[]') } catch { return [] }
  })

  useEffect(() => {
    listProjects()
      .then(setProjects)
      .catch(() => setProjects([]))
      .finally(() => setLoading(false))
  }, [])

  const toggleFavorite = (e, name) => {
    e.stopPropagation()
    const updated = favorites.includes(name)
      ? favorites.filter(f => f !== name)
      : [...favorites, name]
    setFavorites(updated)
    localStorage.setItem('policy_favorites', JSON.stringify(updated))
  }

  const toggleArchive = (e, name) => {
    e.stopPropagation()
    const updated = archived.includes(name)
      ? archived.filter(a => a !== name)
      : [...archived, name]
    setArchived(updated)
    localStorage.setItem('policy_archived', JSON.stringify(updated))
  }

  const confirmAndDelete = async () => {
    const project = confirmDelete
    setConfirmDelete(null)
    setDeleting(project.project_name)
    try {
      await deleteProject(project.project_name)
      setProjects(prev => prev.filter(p => p.project_name !== project.project_name))
    } catch {}
    finally { setDeleting(null) }
  }

  const statusIcon = {
    completed: <CheckCircle2 size={14} className="text-emerald-400" />,
    created:   <Clock size={14} className="text-amber-400" />,
    error:     <AlertTriangle size={14} className="text-red-400" />,
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100">My Policies</h1>
          <p className="text-slate-400 text-sm mt-0.5">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => navigate('/')} className="btn-primary flex items-center gap-2 text-sm">
          <Plus size={14} /> New Policy
        </button>
      </div>

      {loading && (
        <div className="flex items-center gap-3 text-slate-500 py-20 justify-center">
          <Loader2 size={18} className="animate-spin" /> Loading projects...
        </div>
      )}

      {!loading && projects.length === 0 && (
        <div className="text-center py-24 text-slate-500">
          <FolderOpen size={40} className="mx-auto mb-4 opacity-30" />
          <p className="font-semibold">No policies yet</p>
          <p className="text-sm mt-1">Create your first policy from the dashboard.</p>
          <button onClick={() => navigate('/')} className="btn-secondary mt-5 text-sm">Go to Dashboard</button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3">
        {projects.map(p => (
          <div
            key={p.project_name}
            className="card flex items-center justify-between px-5 py-4 hover:bg-navy-700/30 transition-all cursor-pointer animate-slide-up"
            onClick={() => p.status === 'completed'
              ? navigate(`/editor/${p.project_name}/${p.policy_type}`)
              : navigate(`/generate/${p.project_name}/${p.policy_type}`)
            }
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-navy-900/60 border border-navy-700/40 flex items-center justify-center text-lg">🦙</div>
              <div>
                <div className="font-bold text-slate-200 text-sm">{p.project_name?.replace(/_/g,' ')}</div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-slate-500 uppercase tracking-wider">{p.policy_type}</span>
                  {p.company_name && <span className="text-xs text-slate-600">· {p.company_name}</span>}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 mr-2">
                {statusIcon[p.status] || statusIcon.created}
                <span className="capitalize">{p.status}</span>
              </div>
              <span className="text-xs text-slate-600 mr-2">
                {p.created_at ? new Date(p.created_at).toLocaleDateString() : ''}
              </span>

              {/* Star */}
              <button
                onClick={e => toggleFavorite(e, p.project_name)}
                className="p-1.5 rounded-lg transition-all"
                style={{ color: favorites.includes(p.project_name) ? '#f07810' : '#3a6baa' }}
                title={favorites.includes(p.project_name) ? 'Remove from favorites' : 'Add to favorites'}
              >
                <Star size={14} fill={favorites.includes(p.project_name) ? 'currentColor' : 'none'} />
              </button>

              {/* Archive */}
              <button
                onClick={e => toggleArchive(e, p.project_name)}
                className="p-1.5 rounded-lg transition-all"
                style={{ color: archived.includes(p.project_name) ? '#fbbf24' : '#3a6baa' }}
                title={archived.includes(p.project_name) ? 'Unarchive' : 'Archive'}
              >
                <Archive size={14} />
              </button>

              {/* Delete */}
              <button
                onClick={e => { e.stopPropagation(); setConfirmDelete(p) }}
                disabled={deleting === p.project_name}
                className="p-1.5 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-400/10 transition-all"
              >
                {deleting === p.project_name
                  ? <Loader2 size={14} className="animate-spin" />
                  : <Trash2 size={14} />}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Delete confirmation modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background:'rgba(7,14,29,0.75)', backdropFilter:'blur(4px)' }}
          onClick={() => setConfirmDelete(null)}
        >
          <div className="card-elevated w-full max-w-sm mx-4 p-6 animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="flex items-start gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-red-400/15 flex items-center justify-center flex-shrink-0">
                <AlertCircle size={18} className="text-red-400" />
              </div>
              <div>
                <h3 className="font-bold text-slate-100 text-base">Delete Project?</h3>
                <p className="text-slate-400 text-sm mt-1">
                  <span className="text-slate-200 font-semibold">{confirmDelete.project_name.replace(/_/g,' ')}</span> will be permanently deleted including all generated outputs.
                </p>
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setConfirmDelete(null)} className="btn-secondary text-sm"><X size={13} /> Cancel</button>
              <button onClick={confirmAndDelete} className="btn-primary text-sm" style={{ background:'linear-gradient(135deg,#e84040,#b82828)' }}>
                <Trash2 size={13} /> Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
