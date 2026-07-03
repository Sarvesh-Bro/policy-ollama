import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Star, Plus, FolderOpen, Trash2, Loader2, AlertCircle, X } from 'lucide-react'
import { listProjects, deleteProject } from '../services/api'

export default function FavoritesPage() {
  const navigate = useNavigate()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem('policy_favorites') || '[]') } catch { return [] }
  })
  const [deleting, setDeleting] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  useEffect(() => {
    listProjects()
      .then(all => setProjects(all.filter(p => favorites.includes(p.project_name))))
      .catch(() => setProjects([]))
      .finally(() => setLoading(false))
  }, [])

  const saveFavorites = (list) => {
    setFavorites(list)
    localStorage.setItem('policy_favorites', JSON.stringify(list))
  }

  const removeFavorite = (name) => {
    const updated = favorites.filter(f => f !== name)
    saveFavorites(updated)
    setProjects(prev => prev.filter(p => p.project_name !== name))
  }

  const handleDelete = async () => {
    const project = confirmDelete
    setConfirmDelete(null)
    setDeleting(project.project_name)
    try {
      await deleteProject(project.project_name)
      removeFavorite(project.project_name)
    } catch {}
    finally { setDeleting(null) }
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100 flex items-center gap-3">
            <Star size={22} className="text-accent-400" /> Favorites
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">{projects.length} starred {projects.length === 1 ? 'policy' : 'policies'}</p>
        </div>
        <button onClick={() => navigate('/')} className="btn-primary flex items-center gap-2 text-sm">
          <Plus size={14} /> New Policy
        </button>
      </div>

      {loading && (
        <div className="flex items-center gap-3 text-slate-500 py-20 justify-center">
          <Loader2 size={18} className="animate-spin" /> Loading...
        </div>
      )}

      {!loading && projects.length === 0 && (
        <div className="text-center py-24 text-slate-500">
          <Star size={40} className="mx-auto mb-4 opacity-20" />
          <p className="font-semibold">No favorites yet</p>
          <p className="text-sm mt-1">Star a policy from Saved Policies to see it here.</p>
          <button onClick={() => navigate('/projects')} className="btn-secondary mt-5 text-sm">View All Policies</button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3">
        {projects.map(p => (
          <div key={p.project_name}
            className="card flex items-center justify-between px-5 py-4 hover:bg-navy-700/30 transition-all cursor-pointer animate-slide-up"
            onClick={() => navigate(p.status === 'completed' ? `/editor/${p.project_name}/${p.policy_type}` : `/generate/${p.project_name}/${p.policy_type}`)}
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
              <button onClick={e => { e.stopPropagation(); removeFavorite(p.project_name) }}
                className="p-1.5 rounded-lg text-accent-400 hover:bg-accent-500/10 transition-all" title="Remove from favorites">
                <Star size={14} fill="currentColor" />
              </button>
              <button onClick={e => { e.stopPropagation(); setConfirmDelete(p) }}
                disabled={deleting === p.project_name}
                className="p-1.5 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-400/10 transition-all">
                {deleting === p.project_name ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              </button>
            </div>
          </div>
        ))}
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background:'rgba(7,14,29,0.75)', backdropFilter:'blur(4px)' }} onClick={() => setConfirmDelete(null)}>
          <div className="card-elevated w-full max-w-sm mx-4 p-6 animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="flex items-start gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-red-400/15 flex items-center justify-center flex-shrink-0"><AlertCircle size={18} className="text-red-400" /></div>
              <div>
                <h3 className="font-bold text-slate-100 text-base">Delete Project?</h3>
                <p className="text-slate-400 text-sm mt-1"><span className="text-slate-200 font-semibold">{confirmDelete.project_name.replace(/_/g,' ')}</span> will be permanently deleted.</p>
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setConfirmDelete(null)} className="btn-secondary text-sm"><X size={13} /> Cancel</button>
              <button onClick={handleDelete} className="btn-primary text-sm" style={{ background:'linear-gradient(135deg,#e84040,#b82828)' }}><Trash2 size={13} /> Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
