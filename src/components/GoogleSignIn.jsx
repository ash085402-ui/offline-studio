import { useEffect, useRef, useState } from 'react'
import { LogOut, UserRound } from 'lucide-react'
import '../google-sign-in.css'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client'

function readProfile() {
  try { return JSON.parse(sessionStorage.getItem('offline-studio-google-profile') || 'null') } catch { return null }
}

function decodeCredential(credential) {
  const payload = credential.split('.')[1]?.replace(/-/g, '+').replace(/_/g, '/')
  if (!payload) throw new Error('Google credential is invalid')
  const bytes = Uint8Array.from(atob(payload), (character) => character.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(bytes))
}

export function GoogleSignIn() {
  const buttonRef = useRef(null)
  const [profile, setProfile] = useState(readProfile)
  const [status, setStatus] = useState('')

  useEffect(() => {
    if (!CLIENT_ID || profile) return undefined

    let active = true
    const renderGoogleButton = () => {
      if (!active || !buttonRef.current || !window.google?.accounts?.id) return
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: (response) => {
          try {
            const user = decodeCredential(response.credential)
            const nextProfile = { name: user.name || user.given_name || 'Google user', email: user.email || '', picture: user.picture || '' }
            sessionStorage.setItem('offline-studio-google-profile', JSON.stringify(nextProfile))
            setProfile(nextProfile)
            setStatus('')
          } catch {
            setStatus('Google-ի մուտքը չհաջողվեց։ Կրկին փորձեք։')
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      })
      buttonRef.current.replaceChildren()
      window.google.accounts.id.renderButton(buttonRef.current, { type: 'standard', theme: 'filled_black', size: 'medium', shape: 'rectangular', text: 'signin_with', logo_alignment: 'left', locale: 'hy' })
    }

    if (window.google?.accounts?.id) {
      renderGoogleButton()
      return () => { active = false }
    }

    let script = document.querySelector(`script[src="${GOOGLE_SCRIPT}"]`)
    if (!script) {
      script = document.createElement('script')
      script.src = GOOGLE_SCRIPT
      script.async = true
      script.defer = true
      document.head.append(script)
    }
    script.addEventListener('load', renderGoogleButton)
    script.addEventListener('error', () => setStatus('Google մուտքի ծառայությունը հասանելի չէ։'))
    return () => {
      active = false
      script.removeEventListener('load', renderGoogleButton)
    }
  }, [profile])

  const signOut = () => {
    window.google?.accounts?.id?.disableAutoSelect()
    sessionStorage.removeItem('offline-studio-google-profile')
    setProfile(null)
    setStatus('')
  }

  if (!CLIENT_ID) return <div className="google-auth-unconfigured" title="Կարգավորեք VITE_GOOGLE_CLIENT_ID-ը">Google մուտքը կարգավորված չէ</div>

  return (
    <div className="google-auth">
      {profile ? <div className="google-profile">
        {profile.picture ? <img src={profile.picture} alt="" referrerPolicy="no-referrer" /> : <span className="google-profile-fallback"><UserRound size={15} /></span>}
        <span className="google-profile-copy"><b>{profile.name}</b><small>{profile.email}</small></span>
        <button type="button" className="google-logout" onClick={signOut} title="Դուրս գալ" aria-label="Դուրս գալ"><LogOut size={15} /></button>
      </div> : <div className="google-signin-stack"><div ref={buttonRef} className="google-button-mount" /><span className="google-login-status" role="status">{status}</span></div>}
    </div>
  )
}