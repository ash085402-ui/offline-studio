import { useState } from 'react'
import { BookOpen, Check, Plus, ScanSearch, Trash2, X } from 'lucide-react'

const DICTIONARY_KEY = 'offline-studio-proofreading-dictionary'

export function ProofreadingModal({ open, onClose, file, onScan, onNavigate }) {
  const [initialDictionary] = useState(() => {
    try {
      const saved = window.localStorage.getItem(DICTIONARY_KEY)
      if (!saved) return { words: [], status: '' }
      const parsed = JSON.parse(saved)
      if (!Array.isArray(parsed) || parsed.some((word) => typeof word !== 'string')) {
        throw new Error('Պահված բառացանկի ձևաչափը սխալ է։')
      }
      return { words: parsed, status: '' }
    } catch (error) {
      console.error(error)
      return { words: [], status: 'Բառացանկը չհաջողվեց կարդալ տեղային պահոցից։' }
    }
  })
  const [words, setWords] = useState(initialDictionary.words)
  const [wordInput, setWordInput] = useState('')
  const [report, setReport] = useState(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(initialDictionary.status)

  const updateWords = (nextWords) => {
    setWords(nextWords)
    try {
      window.localStorage.setItem(DICTIONARY_KEY, JSON.stringify(nextWords))
      setStatus('')
    } catch (error) {
      console.error(error)
      setStatus('Բառացանկը չհաջողվեց պահպանել տեղային պահոցում։')
    }
  }

  if (!open) return null

  const addWord = (event) => {
    event.preventDefault()
    const word = wordInput.trim()
    if (!word) return
    if (words.some((existing) => existing.toLocaleLowerCase() === word.toLocaleLowerCase())) {
      setStatus('Այս բառն արդեն կա բառացանկում։')
      return
    }
    updateWords([...words, word])
    setWordInput('')
    setReport(null)
  }

  const removeWord = (wordToRemove) => {
    updateWords(words.filter((word) => word !== wordToRemove))
    setReport(null)
  }

  const runScan = async () => {
    setBusy(true)
    setStatus('')
    try {
      setReport(await onScan(words))
    } catch (error) {
      console.error(error)
      setReport(null)
      setStatus(error instanceof Error ? error.message : 'Ստուգումը չհաջողվեց։')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="proofreading-overlay" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="proofreading-modal" role="dialog" aria-modal="true" aria-labelledby="proofreading-title">
        <header className="proofreading-header">
          <div className="proofreading-title">
            <span className="proofreading-icon"><ScanSearch size={19} /></span>
            <div><p className="eyebrow">ՏԵՂԱՅԻՆ ՍՏՈՒԳՈՒՄ</p><h2 id="proofreading-title">Բառերի ստուգում</h2></div>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Փակել"><X size={18} /></button>
        </header>

        <p className="proofreading-description">
          Ավելացրեք ճիշտ բառերը բառացանկում։ Բառացանկից դուրս բառերը կնշվեն փաստաթղթում՝ էջի և տողի համարով։
          Փաստաթուղթը մշակվում է այս սարքում։
        </p>

        <div className="proofreading-file">
          <BookOpen size={16} />
          <span>{file?.name || 'Փաստաթուղթ ընտրված չէ'}</span>
        </div>

        <form className="proofreading-add-form" onSubmit={addWord}>
          <label className="visually-hidden" htmlFor="proofreading-word">Բառ ավելացնել բառացանկին</label>
          <input id="proofreading-word" value={wordInput} onChange={(event) => setWordInput(event.target.value)} placeholder="Մուտքագրեք բառը" autoComplete="off" />
          <button className="button button-primary" type="submit"><Plus size={15} /> Ավելացնել</button>
        </form>

        <div className="proofreading-word-list" aria-label="Պահված բառեր">
          {words.length ? words.map((word) => (
            <span className="proofreading-word" key={word}>
              {word}<button onClick={() => removeWord(word)} aria-label={`${word} բառը հեռացնել`}><Trash2 size={12} /></button>
            </span>
          )) : <p className="proofreading-empty">Բառացանկը դատարկ է։</p>}
        </div>

        <div className="proofreading-actions">
          <span>Պահվում է այս սարքի տեղային հիշողությունում։</span>
          <button className="button button-primary" onClick={runScan} disabled={busy || !file}>
            {busy ? <span className="proofreading-spinner" /> : <ScanSearch size={15} />}
            {busy ? 'Ստուգվում է…' : 'Սկանավորել'}
          </button>
        </div>

        {status && <p className="proofreading-status" role="alert">{status}</p>}

        {report && (
          <section className="proofreading-report" aria-live="polite">
            <h3><span><Check size={15} /></span>{report.length ? `Գտնվել է ${report.length} անհամապատասխանություն` : 'Սխալներ չեն գտնվել'}</h3>
            {report.length > 0 && (
              <ul>
                {report.map((error, index) => (
                  <li key={`${error.page}-${error.line}-${error.word}-${index}`}>
                    <button className="proofreading-result" onClick={() => onNavigate(error)}>
                      <span className="proofreading-result-word">{error.word}</span>
                      <span>էջ {error.page} · տող {error.line}</span>
                      {error.suggestion && <small>Հնարավոր տարբերակ՝ {error.suggestion}</small>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </section>
    </div>
  )
}
