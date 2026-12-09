import { useState } from 'react'
import { LockKeyhole, ShieldCheck } from 'lucide-react'

export function LocalSecuritySettings({
  configured, locked, onLock, onCreatePin, onRemovePin,
  pinInput, setPinInput, pinSetup, setPinSetup, securityMessage
}) {
  const [confirmation, setConfirmation] = useState('')
  const [action, setAction] = useState('')

  const submitPin = async (event) => {
    event.preventDefault()
    if (pinSetup.length < 6) {
      setAction('PIN-ը պետք է պարունակի առնվազն 6 նիշ։')
      return
    }
    if (pinSetup !== confirmation) {
      setAction('PIN-երը չեն համընկնում։')
      return
    }
    const succeeded = await onCreatePin()
    if (succeeded) {
      setConfirmation('')
      setAction('PIN-ը պահպանվեց այս սարքի տեղային պահոցում։')
    }
  }

  const submitRemove = async (event) => {
    event.preventDefault()
    const succeeded = await onRemovePin()
    if (succeeded) setAction('PIN կողպումն անջատված է։')
  }

  return (
    <section className="security-settings" aria-labelledby="security-title">
      <div className="security-settings-heading">
        <span><ShieldCheck size={19} /></span>
        <div><p className="eyebrow">ՏԵՂԱՅԻՆ ՊԱՇՏՊԱՆՈՒԹՅՈՒՆ</p><h2 id="security-title">Մուտքի PIN</h2></div>
      </div>
      <p className="security-disclaimer">PIN-ը կողպում է հավելվածի միջերեսը։ Ֆայլերը պահվում են սարքի IndexedDB-ում, սակայն այս տարբերակում բովանդակությունը սկավառակի վրա ծածկագրված չէ։</p>
      {securityMessage && <p className="security-feedback" role="status">{securityMessage}</p>}
      {action && <p className="security-feedback" role="status">{action}</p>}
      {!configured ? (
        <form className="security-pin-form" onSubmit={submitPin}>
          <label className="create-field">Նոր PIN
            <input type="password" inputMode="numeric" autoComplete="new-password" minLength={6} maxLength={64} value={pinSetup} onChange={(event) => setPinSetup(event.target.value)} required />
          </label>
          <label className="create-field">Կրկնել PIN-ը
            <input type="password" inputMode="numeric" autoComplete="new-password" minLength={6} maxLength={64} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required />
          </label>
          <button className="button button-primary" type="submit"><LockKeyhole size={15} /> Միացնել PIN-ը</button>
        </form>
      ) : (
        <div className="security-configured">
          <p className="security-status"><span className="status-dot" /> PIN պաշտպանությունը միացված է</p>
          {!locked && <button className="button button-primary" onClick={onLock}><LockKeyhole size={15} /> Կողպել հիմա</button>}
          <form className="security-pin-form" onSubmit={submitRemove}>
            <label className="create-field">Հաստատել գործող PIN-ով
              <input type="password" autoComplete="current-password" value={pinInput} onChange={(event) => setPinInput(event.target.value)} required />
            </label>
            <button className="button button-quiet" type="submit">Հեռացնել PIN-ը</button>
          </form>
        </div>
      )}
    </section>
  )
}

export function PinLockScreen({ pinInput, setPinInput, onUnlock, securityMessage }) {
  const submit = (event) => {
    event.preventDefault()
    onUnlock()
  }

  return (
    <main className="pin-lock-screen">
      <form className="pin-lock-panel" onSubmit={submit}>
        <span className="pin-lock-icon"><LockKeyhole size={22} /></span>
        <p className="eyebrow">OFFLINE STUDIO</p>
        <h1>Մուտքագրեք PIN-ը</h1>
        <label className="create-field">Տեղային մուտքի PIN
          <input type="password" autoComplete="current-password" autoFocus value={pinInput} onChange={(event) => setPinInput(event.target.value)} required />
        </label>
        {securityMessage && <p className="security-feedback" role="alert">{securityMessage}</p>}
        <button className="button button-primary" type="submit"><LockKeyhole size={15} /> Բացել</button>
      </form>
    </main>
  )
}
