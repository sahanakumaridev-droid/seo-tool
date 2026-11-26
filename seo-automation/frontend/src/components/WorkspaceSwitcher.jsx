import { useEffect, useState } from 'react'
import { Building2, ChevronDown } from 'lucide-react'
import { listWorkspaces } from '../api'
import useProjectInfo from '../hooks/useProjectInfo'

function applyWorkspace(project) {
  if (!project) return
  try {
    localStorage.setItem('seo_project', JSON.stringify({
      business_name: project.business_name,
      website: project.website,
      business_type: project.business_type,
      base_location: project.base_location,
      workspace_id: project.workspace_id,
      workspace_slug: project.workspace_slug,
    }))
    window.dispatchEvent(new Event('seo_project_updated'))
  } catch { /* ignore */ }
}

export default function WorkspaceSwitcher() {
  const project = useProjectInfo()
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState([])
  const activeId = String(project.workspace_id || localStorage.getItem('seo_workspace_id') || '')

  useEffect(() => {
    listWorkspaces()
      .then((res) => {
        const list = res.data?.workspaces || []
        setRows(list)
        if (!localStorage.getItem('seo_workspace_id') && list[0]) {
          select(list[0])
        }
      })
      .catch(() => setRows([]))
  }, [])

  function select(row) {
    localStorage.setItem('seo_workspace_id', String(row.id))
    applyWorkspace(row.project)
    setOpen(false)
  }

  const active = rows.find((r) => String(r.id) === activeId) || rows[0]
  const label = active?.name || project.business_name || 'Workspace'

  return (
    <div className="workspace-switcher">
      <button type="button" className="workspace-switcher-btn" onClick={() => setOpen((v) => !v)}>
        <Building2 size={14} />
        <span className="truncate">{label}</span>
        <ChevronDown size={12} />
      </button>
      {open && rows.length ? (
        <div className="workspace-switcher-menu">
          {rows.map((row) => (
            <button
              key={row.id}
              type="button"
              className={String(row.id) === String(active?.id) ? 'is-active' : ''}
              onClick={() => select(row)}
            >
              <strong>{row.name}</strong>
              <span>{row.website || row.slug}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}