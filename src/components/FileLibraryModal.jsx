import { useEffect, useState } from 'react'
import { ChevronDown, FileText, FolderOpen, Search, Trash2, Upload, X } from 'lucide-react'
import { createPortal } from 'react-dom'

export function FileLibraryModal({
  open, onClose, files, categories, fileCategory, setFileCategory,
  folders, directoryInputRef, fileInputRef, formatBytes, setSelectedId, setActiveView, onDelete
}) {
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [folderPath, setFolderPath] = useState('*')
  const [query, setQuery] = useState('')
  const [openSections, setOpenSections] = useState({ all: true })

  useEffect(() => {
    if (!open) return undefined
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return
      if (deleteTarget) setDeleteTarget(null)
      else onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose, deleteTarget])

  if (!open) return null

  const locationFiles = files.filter((file) => (
    (folderPath === '*' || (folderPath === 'root' ? !file.folderPath : file.folderPath === folderPath || file.folderPath?.startsWith(`${folderPath}/`))) &&
    file.name.toLowerCase().includes(query.trim().toLowerCase())
  ))
  const sections = [
    { id: 'all', label: 'Բոլոր փաստաթղթերը', files: locationFiles },
    ...categories.map((category) => ({
      ...category,
      files: locationFiles.filter((file) => category.kinds.includes(file.kind)),
    })),
  ]

  const openFile = (id) => {
    setSelectedId(id)
    setActiveView('documents')
    onClose()
  }

  const confirmDelete = async () => {
    if (await onDelete(deleteTarget.id) !== false) setDeleteTarget(null)
  }

  return createPortal((
    <div className="library-drawer-layer" onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <aside className="library-dialog" role="dialog" aria-modal="true" aria-labelledby="library-title">
        <header className="library-header">
          <div>
            <p className="eyebrow">ՏԵՂԱՅԻՆ ՊԱՀՈՑ</p>
            <h2 id="library-title">Փաստաթղթեր <span>{files.length}</span></h2>
          </div>
          <div className="library-header-actions">
            <button className="icon-button" onClick={() => directoryInputRef.current?.click()} aria-label="Ներմուծել թղթապանակ" title="Ներմուծել թղթապանակ"><FolderOpen size={17} /></button>
            <button className="icon-button" onClick={onClose} aria-label="Փակել ֆայլերի պատուհանը"><X size={19} /></button>
          </div>
        </header>
        <label className="library-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Որոնել ֆայլերը" /></label>
        <label className="library-location">Թղթապանակ
          <select value={folderPath} onChange={(event) => setFolderPath(event.target.value)}>
            <option value="*">Բոլոր թղթապանակները</option>
            <option value="root">Առանց թղթապանակի</option>
            {folders.map((folder) => <option key={folder.path} value={folder.path}>{folder.path}</option>)}
          </select>
        </label>
        <div className="library-sections" aria-live="polite">
          {sections.map((section) => {
            const expanded = Boolean(openSections[section.id])
            return <section className="library-section" key={section.id}>
              <button className="library-section-toggle" aria-expanded={expanded} onClick={() => {
                setFileCategory(section.id)
                setOpenSections((current) => ({ ...current, [section.id]: !current[section.id] }))
              }}>
                <span><ChevronDown size={15} className={expanded ? 'library-section-chevron is-open' : 'library-section-chevron'} />{section.label}</span>
                <small>{section.files.length}</small>
              </button>
              {expanded && <div className="library-section-files">
                {section.files.length ? section.files.map((file) => (
                  <div className="library-file-row" key={file.id}>
                    <button className="library-file-open" onClick={() => openFile(file.id)}>
                      <FileText size={18} />
                      <span><b>{file.name}</b><small>{formatBytes(file.size)}{file.folderPath ? ` · ${file.folderPath}` : ''}</small></span>
                    </button>
                    <button className="library-delete-button" onClick={() => setDeleteTarget(file)} aria-label={`${file.name} ֆայլը ջնջել`} title="Ջնջել ֆայլը">
                      <Trash2 size={17} />
                    </button>
                  </div>
                )) : <p className="library-empty">Այս բաժինը դատարկ է։</p>}
              </div>}
            </section>
          })}
          <div className="library-folder-heading">ԹՂԹԱՊԱՆԱԿՆԵՐ</div>
          {folders.map((folder) => (
            <button key={folder.path} className="library-folder-option" onClick={() => setFolderPath(folder.path)} title={folder.path}>
              <FolderOpen size={15} /><span>{folder.path}</span>
              <small>{files.filter((file) => file.folderPath === folder.path || file.folderPath?.startsWith(`${folder.path}/`)).length}</small>
            </button>
          ))}
          {!folders.length && <p className="library-empty">Տեղային թղթապանակներ չկան։</p>}
        </div>
        <footer className="library-footer">
          <button className="button button-outline" onClick={() => fileInputRef.current?.click()}><Upload size={15} /> Ներմուծել ֆայլեր</button>
        </footer>
        {deleteTarget && (
          <div className="delete-confirm-backdrop" onClick={(event) => { if (event.target === event.currentTarget) setDeleteTarget(null) }}>
            <section className="delete-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-confirm-title">
              <h3 id="delete-confirm-title">Ջնջե՞լ ֆայլը</h3>
              <p>{deleteTarget.name}</p>
              <div className="delete-confirm-actions">
                <button className="button button-quiet" onClick={() => setDeleteTarget(null)}>Ոչ</button>
                <button className="button delete-confirm-yes" onClick={confirmDelete}>Այո</button>
              </div>
            </section>
          </div>
        )}
      </aside>
    </div>
  ), document.body)
}