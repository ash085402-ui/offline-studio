import React from 'react'
import {
  Activity, AudioLines, EllipsisVertical, FileImage, FilePlus2, FileText, Menu, Printer, Save, ShieldCheck, Sparkles, Upload, X, Settings, CheckCheck, Grid2X2
} from 'lucide-react'
import { CreateDocumentModal } from './CreateDocumentModal'
import { FileLibraryModal } from './FileLibraryModal'
import { LocalSecuritySettings } from './LocalSecurity'
import { MediaStudio } from './MediaStudio'
import { ImageStudio } from './ImageStudio'
import { GoogleSignIn } from './GoogleSignIn'

export function MobileStudio({
  files, selectedId, setSelectedId, activeView, setActiveView, search, setSearch,
  busy, message, setMessage, pageCount, editing, toggleEditing, saveDocument, canEdit,
  openPrintPreview, closeSelectedFile, fileInputRef, handleUpload, viewerRef, directoryInputRef, folders,
  fileDrawerOpen, setFileDrawerOpen, menuOpen, setMenuOpen, formatBytes, removeFile,
  FILE_CATEGORIES, openCategories, setOpenCategories, resourceMemory, createModalOpen, setCreateModalOpen,
  pinHash, createPin, removePin, pinInput, setPinInput, pinSetup, setPinSetup, securityMessage, lockApp,
  createDocument, newDocTitle, setNewDocTitle, newDocText, setNewDocText,
  newDocFormat, setNewDocFormat, newDocOutputFormat, setNewDocOutputFormat, PAPER_SIZES,
  fileCategory, setFileCategory, language, setLanguage, uiText, runSpellCheck, spellChecking, spellResults, onSpellResultClick,
  spellReportOpen, setSpellReportOpen, settingsOpen, setSettingsOpen,
  pagePreviewOpen, setPagePreviewOpen, previewRef, previewIndex, setPreviewIndex, openPagePreview,
  theme, setTheme, defaultPaper, setDefaultPaper, previewLayout, setPreviewLayout,
  previewZoom, setPreviewZoom, spellRedUnderline, setSpellRedUnderline,
  spellUnderlineEditing, setSpellUnderlineEditing, openCreateModal,
}) {
  return (
    <div className={`mobile-studio-wrapper ${activeView === 'images' ? 'image-view-shell' : ''}`} style={{ display: 'flex', flexDirection: 'column', width: '100%', height: activeView === 'images' ? 'auto' : '100vh', minHeight: '100vh', overflow: activeView === 'images' ? 'visible' : 'hidden' }}>
      <header className="topbar" style={{ padding: '0 12px', height: '56px' }}>
        <div className="topbar-leading" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button className="icon-button" onClick={() => setMenuOpen(true)} aria-label="Մենյու"><Menu size={20} /></button>
          {activeView === 'documents' ? <div className="format-menu-anchor">
            <button className="icon-button format-menu-trigger" onPointerDown={(event) => event.stopPropagation()} onClick={() => setFileDrawerOpen((isOpen) => !isOpen)} aria-label="Ֆայլերի ցանկ" aria-expanded={fileDrawerOpen}><EllipsisVertical size={20} /></button>
            <span className="studio-wordmark">Offline Studio</span>
            <FileLibraryModal open={fileDrawerOpen} onClose={() => setFileDrawerOpen(false)} files={files}
              categories={FILE_CATEGORIES} fileCategory={fileCategory} setFileCategory={setFileCategory}
              folders={folders} directoryInputRef={directoryInputRef} fileInputRef={fileInputRef} formatBytes={formatBytes}
              setSelectedId={setSelectedId} setActiveView={setActiveView} onDelete={removeFile} />
          </div> : <span className="topbar-path" style={{ fontSize: '13px' }}><b>MOBILE</b> / {activeView.toUpperCase()}</span>}
        </div>
        <div className="topbar-actions">
          <GoogleSignIn />
          {activeView === 'documents' && selectedId && (
            <>
              {canEdit && <button className={`button ${editing ? 'button-primary' : 'button-quiet'}`} onClick={editing ? saveDocument : toggleEditing} disabled={editing && busy} title={editing ? 'Պահպանել' : uiText?.edit} aria-label={editing ? 'Պահպանել' : uiText?.edit}>{editing ? <><Save size={14} /><span>Պահպանել</span></> : <><FileText size={14} /><span>{uiText?.edit || 'Խմբագրել'}</span></>}</button>}
              <button className="button button-quiet compact-button" onClick={runSpellCheck} disabled={spellChecking || editing} title={uiText?.check} aria-label={uiText?.check}><CheckCheck size={14} /></button>
              <button className="button button-quiet compact-button" onClick={openPagePreview} title="Էջերի նախադիտում" aria-label="Էջերի նախադիտում"><Grid2X2 size={14} /></button>
              <button className="button button-primary compact-button" onClick={openPrintPreview}><Printer size={14} /></button>
            </>
          )}
          {activeView === 'documents' && <>
            <button className="button button-quiet" onClick={() => fileInputRef.current?.click()} aria-label="Բացել ֆայլ"><Upload size={14} /></button>
            <input ref={fileInputRef} className="visually-hidden" type="file" multiple accept=".docx,.doc,.pdf,.xlsx,.xls,.csv,.txt,.rtf,.png,.jpg,.jpeg" onChange={handleUpload} />
            <input ref={directoryInputRef} className="visually-hidden" type="file" multiple webkitdirectory="" onChange={handleUpload} />
          </>}
        </div>
      </header>

      {menuOpen && (
        <div className="mobile-menu-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000, display: 'flex' }}>
          <div style={{ width: '280px', background: '#0b1220', height: '100%', padding: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#fff', fontWeight: 'bold' }}>{uiText?.menu}</span>
              <button className="icon-button" onClick={() => setMenuOpen(false)}><X size={18} /></button>
            </div>
            <button className="nav-item" onClick={() => { setActiveView('home'); setMenuOpen(false) }}><Activity size={16} /> {uiText?.home}</button>
            <button className="nav-item" onClick={() => { setActiveView('documents'); setMenuOpen(false) }}><FileText size={16} /> {uiText?.documents} ({files.length})</button>
            <button className="nav-item" onClick={() => { setActiveView('media'); setMenuOpen(false) }}><AudioLines size={16} /> Մեդիա ստուդիա</button>
            <button className="nav-item" onClick={() => { setActiveView('images'); setMenuOpen(false) }}><FileImage size={16} /> Պատկերների ստուդիա</button>
            <button className="nav-item" onClick={() => { openCreateModal(); setMenuOpen(false) }}><FilePlus2 size={16} /> {uiText?.newDocument}</button>
            <button className="nav-item" onClick={() => { setActiveView('security'); setMenuOpen(false) }}><ShieldCheck size={16} /> {uiText?.security}</button>
            <button className="nav-item" onClick={() => { setSettingsOpen(true); setMenuOpen(false) }}><Settings size={16} /> {uiText?.settings || 'Կարգավորումներ'}</button>
          </div>
        </div>
      )}

      {message && <div className="notice" style={{ margin: '8px' }}><span>{message}</span><button className="icon-button" onClick={() => setMessage('')}><X size={14} /></button></div>}

      <main className={activeView === 'images' ? 'image-main-area' : ''} style={{ flex: 1, overflowY: activeView === 'images' ? 'visible' : 'auto', minHeight: activeView === 'images' ? 'auto' : 0, position: 'relative', display: 'flex', flexDirection: 'column' }}>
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
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
            {selectedId && <div style={{ padding: '10px 16px', background: '#111b2d', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#e2e8f0', fontSize: '13px' }}>Ընթերցող</span>
              <button className="button button-outline" style={{ fontSize: '12px', padding: '4px 10px' }} onClick={() => setFileDrawerOpen(true)}>Ցանկ</button>
            </div>}
            <div ref={viewerRef} style={{ flex: 1, overflow: 'auto', padding: '12px', background: '#050811' }} className="document-pages" />
          </div>
        )}

        {activeView === 'media' && <MediaStudio />}
        {activeView === 'images' && <ImageStudio />}

        {activeView === 'security' && (
          <div style={{ padding: '16px', color: '#fff' }}>
            <h3>Անվտանգություն</h3>
            <p style={{ color: '#94a3b8', marginTop: '8px' }}>Տվյալները պահվում են սարքի հիշողության մեջ։</p>
            <LocalSecuritySettings configured={Boolean(pinHash)} locked={false} onLock={lockApp}
              onCreatePin={createPin} onRemovePin={removePin} pinInput={pinInput} setPinInput={setPinInput}
              pinSetup={pinSetup} setPinSetup={setPinSetup} securityMessage={securityMessage} />
          </div>
        )}

        {settingsOpen && (
          <div className="settings-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setSettingsOpen(false)}>
            <div className="settings-modal" role="dialog" aria-modal="true" aria-label={uiText?.settings}>
              <div className="settings-modal-header"><h1>{uiText?.settings}</h1><button className="icon-button" onClick={() => setSettingsOpen(false)}><X size={18} /></button></div>
              <div className="settings-modal-body">
                <div className="settings-section-row"><div><h2>{uiText?.language}</h2><p>{uiText?.languageHint}</p></div><select className="settings-select" value={language} onChange={(event) => setLanguage(event.target.value)}><option value="hy">Հայերեն</option><option value="ru">Русский</option><option value="en">English</option></select></div>
                <div className="settings-section-row"><div><h2>Տեսք և էջադրում</h2><p>Թեմա և թղթի ձևաչափ</p></div><div className="theme-options"><button className={theme === 'dark' ? 'theme-option active' : 'theme-option'} onClick={() => setTheme('dark')}>Մութ</button><button className={theme === 'soft-dark' ? 'theme-option active' : 'theme-option'} onClick={() => setTheme('soft-dark')}>Մեղմ մուգ</button><button className={theme === 'light' ? 'theme-option active' : 'theme-option'} onClick={() => setTheme('light')}>Լուսավոր</button></div></div>
                <div className="settings-section-row"><div><h2>Լռելյայն թուղթ</h2><p>Նոր փաստաթղթի չափը</p></div><select className="settings-select" value={defaultPaper} onChange={(event) => setDefaultPaper(event.target.value)}>{Object.keys(PAPER_SIZES).map((size) => <option key={size} value={size}>{PAPER_SIZES[size].label}</option>)}</select></div>
                <div className="settings-section-row"><div><h2>Նախադիտում</h2><p>Դասավորություն և Zoom</p></div><div className="layout-options"><button className={previewLayout === 'single' ? 'theme-option active' : 'theme-option'} onClick={() => setPreviewLayout('single')}>Մեկ էջ</button><button className={previewLayout === 'spread' ? 'theme-option active' : 'theme-option'} onClick={() => setPreviewLayout('spread')}>Կողք-կողքի</button><label className="zoom-control"><input type="range" min="50" max="125" value={previewZoom} onChange={(event) => setPreviewZoom(Number(event.target.value))} /> <b>{previewZoom}%</b></label></div></div>
                <div className="settings-section-row"><div><h2>Ուղղագրություն</h2><p>Կարմիր ընդգծման ընտրանքներ</p></div><div className="settings-switches"><label><input type="checkbox" checked={spellRedUnderline} onChange={(event) => setSpellRedUnderline(event.target.checked)} /> Միայն տառասխալները</label><label><input type="checkbox" checked={spellUnderlineEditing} onChange={(event) => setSpellUnderlineEditing(event.target.checked)} /> Ընդգծում խմբագրման ընթացքում</label></div></div>
              </div>
            </div>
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
                <label className="zoom-control">−<input type="range" min="50" max="125" value={previewZoom} onChange={(event) => setPreviewZoom(Number(event.target.value))} />+ <b>{previewZoom}%</b></label>
              </div>
            </div>
          </div>
        )}

        {spellReportOpen && activeView === 'documents' && (
          <div className="spell-report mobile-spell-report" role="dialog" aria-label={uiText?.checkReport}>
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
      </main>
      <CreateDocumentModal open={createModalOpen} onClose={() => setCreateModalOpen(false)} onCreate={createDocument}
        title={newDocTitle} setTitle={setNewDocTitle} text={newDocText} setText={setNewDocText}
        paperFormat={newDocFormat} setPaperFormat={setNewDocFormat} outputFormat={newDocOutputFormat} setOutputFormat={setNewDocOutputFormat} paperSizes={PAPER_SIZES} creating={busy} />
    </div>
  )
}