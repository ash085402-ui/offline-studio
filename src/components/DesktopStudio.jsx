import React from 'react'
import {
  Activity, AudioLines, ChevronDown, Database, EllipsisVertical, FileImage, FileText, Pencil, Printer, Save, Search,
  ShieldCheck, Sparkles, Upload, X, Settings, CheckCheck, Grid2X2
} from 'lucide-react'
import { CreateDocumentModal } from './CreateDocumentModal'
import { FileLibraryModal } from './FileLibraryModal'
import { LocalSecuritySettings } from './LocalSecurity'
import { MediaStudio } from './MediaStudio'
import { ImageStudio } from './ImageStudio'
import { GoogleSignIn } from './GoogleSignIn'

export function DesktopStudio({
  files, selectedId, setSelectedId, activeView, setActiveView, search, setSearch,
  busy, message, setMessage, pageCount, editing, toggleEditing, saveDocument, canEdit,
  language, setLanguage, uiText, runSpellCheck, spellChecking, spellResults, onSpellResultClick,
  spellReportOpen, setSpellReportOpen, settingsOpen, setSettingsOpen,
  pagePreviewOpen, setPagePreviewOpen, previewRef, previewIndex, setPreviewIndex, openPagePreview,
  theme, setTheme, defaultPaper, setDefaultPaper, previewLayout, setPreviewLayout,
  previewZoom, setPreviewZoom, spellRedUnderline, setSpellRedUnderline,
  spellUnderlineEditing, setSpellUnderlineEditing,
  openPrintPreview, closeSelectedFile, fileInputRef, handleUpload, viewerRef, directoryInputRef, folders,
  findOpen, setFindOpen, findMode, openFindPanel, findQuery, setFindQuery,
  findCount, findIndex, replaceQuery, setReplaceQuery, replaceAllMatches,
  moveFindResult, goToPage, setGoToPage, navigateToPage, paperSize,
  previewOpen, setPreviewOpen, previewPage, changePreviewPage, copies, setCopies,
  pageRange, setPageRange, printDocument, createModalOpen, setCreateModalOpen,
  openCreateModal, createDocument, newDocTitle, setNewDocTitle, newDocText,
  setNewDocText, newDocFormat, setNewDocFormat, newDocOutputFormat, setNewDocOutputFormat, pinHash, createPin, unlock,
  removePin, pinInput, setPinInput, pinSetup, setPinSetup, resourceMemory, securityMessage, lockApp,
  formatBytes, FILE_CATEGORIES, PAPER_SIZES, openCategories, setOpenCategories,
  fileDrawerOpen, setFileDrawerOpen, fileCategory, setFileCategory,
  renamingId, renameValue, setRenameValue, saveRename, removeFile, openFileMenuId,
  setOpenFileMenuId, fileMenuRef
}) {
  const pageZoom = previewZoom
  return (
    <div className={`desktop-studio-wrapper ${activeView === 'images' ? 'image-view-shell' : ''}`} style={{ display: 'flex', width: '100%', height: activeView === 'images' ? 'auto' : '100vh', minHeight: '100vh', overflow: activeView === 'images' ? 'visible' : 'hidden' }}>
      <aside className="sidebar sidebar-desktop">
        <div className="brand-row">
          <span className="brand-mark"><Sparkles size={17} /></span>
          <span className="brand-name">OFFLINE <b>STUDIO</b><small>DESKTOP WORKSPACE</small></span>
        </div>
        <div className="side-label">{language === 'ru' ? 'РАБОЧЕЕ ПРОСТРАНСТВО' : language === 'en' ? 'WORKSPACE' : 'ԱՇԽԱՏԱՏԱՐԱԾՔ (ԿՈՄՊՅՈՒՏԵՐ)'}</div>
        <nav className="section-nav" aria-label={uiText?.homePanel}>
          <button className={activeView === 'home' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveView('home')}><Activity size={17} /> {uiText?.homePanel}</button>
          <button className={activeView === 'documents' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveView('documents')}><FileText size={17} /> {uiText?.documents} <span className="nav-count">{files.length}</span></button>
          <button className={activeView === 'media' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveView('media')}><AudioLines size={17} /> Մեդիա ստուդիա</button>
          <button className={activeView === 'images' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveView('images')}><FileImage size={17} /> Պատկերների ստուդիա</button>
          <button className="nav-item" onClick={openCreateModal}><Pencil size={17} /> {uiText?.newDocument}</button>
          <button className={activeView === 'security' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveView('security')}><ShieldCheck size={17} /> {uiText?.security}</button>
          <button className="nav-item" onClick={() => setSettingsOpen(true)}><Settings size={17} /> {uiText?.settings || 'Կարգավորումներ'}</button>
        </nav>
        <div className="side-storage">
          <div className="storage-head"><span><Database size={15} /> {uiText?.localStorage}</span><span className="online-dot" /></div>
          <strong>{files.length} <small>{language === 'ru' ? 'файлов' : language === 'en' ? 'files' : 'ֆայլ'}</small></strong>
          <p>{uiText?.storageText}</p>
        </div>
        <div className="side-bottom"><span className="status-dot" /> {uiText?.desktopMode} <span className="version">v10.0</span></div>
      </aside>

      <main className={`main-area ${activeView === 'images' ? 'image-main-area' : ''}`} style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header className="topbar">
          <div className="topbar-leading">
            {activeView === 'documents' ? (
              <div className="format-menu-anchor">
                <button className="icon-button format-menu-trigger" onPointerDown={(event) => event.stopPropagation()} onClick={() => setFileDrawerOpen((isOpen) => !isOpen)} aria-label="Ֆայլերի ցանկ" aria-expanded={fileDrawerOpen}><EllipsisVertical size={20} /></button>
                <span className="studio-wordmark">Offline Studio</span>
                <FileLibraryModal open={fileDrawerOpen} onClose={() => setFileDrawerOpen(false)} files={files}
                  categories={FILE_CATEGORIES} fileCategory={fileCategory} setFileCategory={setFileCategory}
                  folders={folders} directoryInputRef={directoryInputRef} fileInputRef={fileInputRef} formatBytes={formatBytes}
                  setSelectedId={setSelectedId} setActiveView={setActiveView} onDelete={removeFile} />
              </div>
            ) : <span className="topbar-path">DESKTOP STUDIO <span>/</span> {activeView.toUpperCase()}</span>}
          </div>
          <div className="topbar-actions">
            <GoogleSignIn />
            {activeView === 'documents' && selectedId && (
              <>
                {canEdit && <button className={`button ${editing ? 'button-primary' : 'button-quiet'}`} onClick={editing ? saveDocument : toggleEditing} disabled={editing && busy} title={editing ? 'Պահպանել' : uiText?.edit} aria-label={editing ? 'Պահպանել' : uiText?.edit}>{editing ? <><Save size={15} /><span>Պահպանել</span></> : <><Pencil size={15} /><span>{uiText?.edit || 'Խմբագրել'}</span></>}</button>}
                <button className="button button-quiet" onClick={runSpellCheck} disabled={spellChecking || editing} title={uiText?.check}><CheckCheck size={15} /><span>{spellChecking ? '...' : (uiText?.check || 'Ստուգել')}</span></button>
                <button className="button button-quiet" onClick={openPagePreview} title={uiText?.pagePreview} aria-label={uiText?.pagePreview}><Grid2X2 size={15} /></button>
                <button className="button button-primary compact-button" onClick={openPrintPreview}><Printer size={15} /><span>{uiText?.print}</span></button>
                <button className="button button-quiet" onClick={closeSelectedFile} title={uiText?.close}><X size={15} /></button>
              </>
            )}
            {activeView === 'documents' && <>
              <button className="button button-quiet" onClick={() => fileInputRef.current?.click()}><Upload size={15} /><span>{uiText?.openFile}</span></button>
              <input ref={fileInputRef} className="visually-hidden" type="file" multiple accept=".docx,.doc,.pdf,.xlsx,.xls,.csv,.txt,.rtf,.png,.jpg,.jpeg" onChange={handleUpload} />
              <input ref={directoryInputRef} className="visually-hidden" type="file" multiple webkitdirectory="" onChange={handleUpload} />
            </>}
          </div>
        </header>

        {message && <div className="notice" role="status"><span>{message}</span><button className="icon-button" onClick={() => setMessage('')}><X size={15} /></button></div>}

        {activeView === 'home' && (
          <div className="welcome-page">
            <section className="welcome-stage">
              <div className="welcome-copy-block">
                <p className="eyebrow">{uiText?.homeEyebrow}</p>
                <h1>{uiText?.homeTitle} <span>{uiText?.homeAccent}</span></h1>
                <p>{uiText?.homeText}</p>
              </div>
              <div className="welcome-visual" aria-hidden="true">
                <div className="welcome-paper welcome-paper-back"><i /><i /><i /></div>
                <div className="welcome-paper welcome-paper-front"><span className="welcome-paper-mark"><Sparkles size={18} /></span><b>Offline<br />Studio</b><i /><i /><i /></div>
                <div className="welcome-format format-word">WORD</div><div className="welcome-format format-pdf">PDF</div><div className="welcome-format format-sheet">XLS</div>
              </div>
            </section>
            <section className="welcome-values" aria-label="Offline Studio-ի առանձնահատկությունները">
              <article><span>01</span><div><h2>{uiText?.localStorageTitle}</h2><p>{uiText?.localStorageText}</p></div></article>
              <article><span>02</span><div><h2>{uiText?.workspaceTitle}</h2><p>{uiText?.workspaceText}</p></div></article>
              <article><span>03</span><div><h2>{uiText?.offlineTitle}</h2><p>{uiText?.offlineText}</p></div></article>
            </section>
          </div>
        )}

        {activeView === 'documents' && (
          <div className="document-workspace" style={{ display: 'flex', flex: 1, minHeight: 0 }}>
            <aside className="file-rail" style={{ width: '320px', borderRight: '1px solid rgba(148,163,184,0.1)', display: 'flex', flexDirection: 'column' }}>
              <div className="rail-heading"><div><p className="eyebrow">ԱՐԽԻՎ</p><h2>Ֆայլեր <span>{files.length}</span></h2></div></div>
              <label className="search-box"><Search size={15} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Որոնել" /></label>
              <div className="category-list" style={{ flex: 1, overflowY: 'auto' }}>
                {FILE_CATEGORIES.filter((category) => fileCategory === 'all' || category.id === fileCategory).map((category) => {
                  const categoryFiles = files.filter((f) => category.kinds.includes(f.kind) && f.name.toLowerCase().includes(search.toLowerCase()))
                  const isOpen = Boolean(openCategories[category.id])
                  return (
                    <div className="file-category" key={category.id}>
                      <button className="category-toggle" onClick={() => setOpenCategories((c) => ({ ...c, [category.id]: !c[category.id] }))}>
                        <span><ChevronDown size={14} className={isOpen ? 'category-chevron is-open' : 'category-chevron'} />{category.label}</span>
                        <span className="category-count">{categoryFiles.length}</span>
                      </button>
                      {isOpen && <div className="file-list">
                        {categoryFiles.map((file) => (
                          <div key={file.id} className={`file-row ${selectedId === file.id ? 'file-selected' : ''}`}>
                            <button className="file-open" onClick={() => setSelectedId(file.id)}>
                              <FileText size={15} />
                              <span className="file-info"><b>{file.name}</b><small>{formatBytes(file.size)}</small></span>
                            </button>
                          </div>
                        ))}
                      </div>}
                    </div>
                  )
                })}
              </div>
            </aside>
            <section className="viewer-area" style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#070b14' }}>
              <div className="paper-stage" style={{ flex: 1, overflow: 'auto', padding: '20px' }}>
                <div ref={viewerRef} className={`document-pages ${selectedId ? '' : 'is-empty'} ${editing ? 'is-editing' : ''}`} />
              </div>
            </section>
          </div>
        )}

        {activeView === 'media' && <MediaStudio />}
        {activeView === 'images' && <ImageStudio />}

        {activeView === 'security' && (
          <div className="page-content security-page">
            <h1 style={{ color: '#fff' }}>Անվտանգություն և Կարգավորումներ</h1>
            <p>Տվյալները պահվում են բացառապես ձեր համակարգչի IndexedDB-ում։</p>
            <LocalSecuritySettings configured={Boolean(pinHash)} locked={false} onLock={lockApp}
              onCreatePin={createPin} onRemovePin={removePin} pinInput={pinInput} setPinInput={setPinInput}
              pinSetup={pinSetup} setPinSetup={setPinSetup} securityMessage={securityMessage} />
          </div>
        )}

        {settingsOpen && (
          <div className="settings-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setSettingsOpen(false)}>
            <div className="settings-modal" role="dialog" aria-modal="true" aria-label={uiText?.settings}>
              <div className="settings-modal-header"><h1>{uiText?.settings}</h1><button className="icon-button" onClick={() => setSettingsOpen(false)} aria-label="Close"><X size={18} /></button></div>
              <div className="settings-modal-body">
                <div className="settings-section-row"><div><h2>{uiText?.language}</h2><p>{uiText?.languageHint}</p></div><select className="settings-select" value={language} onChange={(event) => setLanguage(event.target.value)}><option value="hy">Հայերեն</option><option value="ru">Русский</option><option value="en">English</option></select></div>
                <div className="settings-section-row settings-theme-row"><div><h2>Տեսք և էջադրում</h2><p>Թեմա, լռելյայն թուղթ և նախադիտում</p></div><div className="theme-options"><button className={theme === 'dark' ? 'theme-option active' : 'theme-option'} onClick={() => setTheme('dark')}>Մութ</button><button className={theme === 'soft-dark' ? 'theme-option active' : 'theme-option'} onClick={() => setTheme('soft-dark')}>Մեղմ մուգ</button><button className={theme === 'light' ? 'theme-option active' : 'theme-option'} onClick={() => setTheme('light')}>Լուսավոր</button></div></div>
                <div className="settings-section-row"><div><h2>Լռելյայն թղթի ձևաչափ</h2><p>Նոր փաստաթղթի սկզբնական չափը</p></div><select className="settings-select" value={defaultPaper} onChange={(event) => setDefaultPaper(event.target.value)}>{Object.keys(PAPER_SIZES).map((size) => <option key={size} value={size}>{PAPER_SIZES[size].label}</option>)}</select></div>
                <div className="settings-section-row"><div><h2>Նախադիտման դասավորություն</h2><p>Էջերի ցուցադրում և լռելյայն մասշտաբ</p></div><div className="layout-options"><button className={previewLayout === 'single' ? 'theme-option active' : 'theme-option'} onClick={() => setPreviewLayout('single')}>Մեկ էջ</button><button className={previewLayout === 'spread' ? 'theme-option active' : 'theme-option'} onClick={() => setPreviewLayout('spread')}>Երկու էջ կողք-կողքի</button><label className="zoom-control">Zoom <input type="range" min="50" max="125" value={previewZoom} onChange={(event) => setPreviewZoom(Number(event.target.value))} /> <b>{previewZoom}%</b></label></div></div>
                <div className="settings-section-row"><div><h2>Ուղղագրական ստուգում</h2><p>Կարմիր ընդգծում և խմբագրման վարք</p></div><div className="settings-switches"><label><input type="checkbox" checked={spellRedUnderline} onChange={(event) => setSpellRedUnderline(event.target.checked)} /> Միայն տառասխալները կարմիր ընդգծել</label><label><input type="checkbox" checked={spellUnderlineEditing} onChange={(event) => setSpellUnderlineEditing(event.target.checked)} /> Անջատել/միացնել ընդգծումը խմբագրման ընթացքում</label></div></div>
              </div>
            </div>
          </div>
        )}

        {spellReportOpen && activeView === 'documents' && (
          <div className="spell-report" role="dialog" aria-label={uiText?.checkReport}>
            <div className="spell-report-header">
              <h2><CheckCheck size={16} /> {uiText?.checkReport}</h2>
              <button className="icon-button" onClick={() => setSpellReportOpen(false)} aria-label="Close"><X size={15} /></button>
            </div>
            {spellResults.length === 0 ? <p className="spell-empty">{spellChecking ? '...' : uiText?.noErrors}</p> : (
              <div className="spell-results">
                {spellResults.map((result, index) => (
                  <button type="button" className="spell-result" key={`${result.page}-${result.line}-${result.word}-${index}`} onClick={() => onSpellResultClick(result)}>
                    <span className="spell-result-main"><b>{result.word}</b><span>→ {result.suggestion || '—'}</span></span>
                    <small>{uiText?.page} {result.page} · {uiText?.line} {result.line}</small>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {pagePreviewOpen && (
          <div className="page-preview-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setPagePreviewOpen(false)}>
            <div className="page-preview-modal word-preview-modal" role="dialog" aria-modal="true" aria-label={uiText?.pagePreview}>
              <div className="page-preview-header"><div><b>{uiText?.pagePreview}</b></div><button className="icon-button" onClick={() => setPagePreviewOpen(false)}><X size={18} /></button></div>
              <div ref={previewRef} className={`word-preview-stage preview-layout-${previewLayout}`} />
              <div className="word-preview-footer">
                <button className="icon-button" disabled={previewIndex <= 1} onClick={() => setPreviewIndex((index) => Math.max(1, index - 1))}>‹</button>
                <span>{previewIndex} {uiText?.pagesOf} {pageCount}</span>
                <button className="icon-button" disabled={previewIndex >= pageCount} onClick={() => setPreviewIndex((index) => Math.min(pageCount, index + 1))}>›</button>
                <label className="zoom-control">−<input type="range" min="50" max="125" value={pageZoom} onChange={(event) => setPageZoom(Number(event.target.value))} />+ <b>{pageZoom}%</b></label>
              </div>
            </div>
          </div>
        )}
      </main>
      <CreateDocumentModal open={createModalOpen} onClose={() => setCreateModalOpen(false)} onCreate={createDocument}
        title={newDocTitle} setTitle={setNewDocTitle} text={newDocText} setText={setNewDocText}
        paperFormat={newDocFormat} setPaperFormat={setNewDocFormat} outputFormat={newDocOutputFormat} setOutputFormat={setNewDocOutputFormat} paperSizes={PAPER_SIZES} creating={busy} />
    </div>
  )
}