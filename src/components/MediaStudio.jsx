import { useEffect, useState } from 'react'
import {
  AudioLines, Captions, Clapperboard, Crop, FileAudio2, Film, Mic2, Scissors,
  SlidersHorizontal, Upload, Volume2, WandSparkles
} from 'lucide-react'
import '../media-studio.css'

const AUDIO_TOOLS = [
  { id: 'noise', label: 'Աղմուկի մաքրում', detail: 'Ֆոնային աղմուկ և ձայնի մեկուսացում', icon: WandSparkles },
  { id: 'speed', label: 'Արագություն և տոնայնություն', detail: 'Կարգավորել նվագարկման բնույթը', icon: SlidersHorizontal },
  { id: 'fade', label: 'Fade In / Fade Out', detail: 'Սահուն մուտք և ելք', icon: Volume2 },
  { id: 'silence', label: 'Լռության հեռացում', detail: 'Կարճացնել դադարները', icon: Scissors },
]

const VIDEO_TOOLS = [
  { id: 'compress', label: 'Սեղմել վիդեոն', detail: 'Ընտրել արտահանման որակը', icon: Clapperboard },
  { id: 'crop', label: 'Կադրի ձևաչափ', detail: '9:16, 1:1 կամ 16:9', icon: Crop },
  { id: 'extract', label: 'Առանձնացնել', detail: 'Աուդիո կամ կադր', icon: FileAudio2 },
  { id: 'gif', label: 'Ստեղծել GIF', detail: 'Ընտրել կարճ հատված', icon: Film },
  { id: 'watermark', label: 'Տեքստ և ջրանիշ', detail: 'Վերնագիր կամ լոգո', icon: Captions },
]

export function MediaStudio() {
  const [kind, setKind] = useState('audio')
  const [tool, setTool] = useState('noise')
  const [mediaFile, setMediaFile] = useState(null)
  const [mediaUrl, setMediaUrl] = useState('')
  const [ratio, setRatio] = useState('16:9')
  const [noiseLevel, setNoiseLevel] = useState('medium')
  const [speed, setSpeed] = useState(1)
  const [pitch, setPitch] = useState(0)
  const [fadeIn, setFadeIn] = useState(0.5)
  const [fadeOut, setFadeOut] = useState(0.5)
  const [silenceThreshold, setSilenceThreshold] = useState(-38)
  const [quality, setQuality] = useState('balanced')
  const [watermark, setWatermark] = useState('')

  useEffect(() => {
    return () => {
      if (mediaUrl) URL.revokeObjectURL(mediaUrl)
    }
  }, [mediaUrl])

  const tools = kind === 'audio' ? AUDIO_TOOLS : VIDEO_TOOLS
  const accept = kind === 'audio' ? 'audio/*' : 'video/*'
  const onFileChange = (event) => {
    const file = event.target.files?.[0] || null
    setMediaFile(file)
    setMediaUrl(file ? URL.createObjectURL(file) : '')
  }

  const changeKind = (nextKind) => {
    setKind(nextKind)
    setTool(nextKind === 'audio' ? 'noise' : 'compress')
    setMediaFile(null)
    setMediaUrl('')
  }

  return (
    <div className="media-page">
      <header className="media-heading">
        <div>
          <p className="eyebrow">ՍՏԵՂԾԱԳՈՐԾԱԿԱՆ ԱՇԽԱՏԱՏԱՐԱԾՔ</p>
          <h1>Մեդիա <span>ստուդիա</span></h1>
          <p>Աուդիոյի և վիդեոյի մշակման գործիքներ</p>
        </div>
        <div className="media-kind-switch" role="tablist" aria-label="Մեդիայի տեսակ">
          <button type="button" role="tab" aria-selected={kind === 'audio'} className={kind === 'audio' ? 'active' : ''} onClick={() => changeKind('audio')}><AudioLines size={16} /> Աուդիո</button>
          <button type="button" role="tab" aria-selected={kind === 'video'} className={kind === 'video' ? 'active' : ''} onClick={() => changeKind('video')}><Film size={16} /> Վիդեո</button>
        </div>
      </header>

      <div className="media-layout">
        <aside className="media-tools" aria-label="Մշակման գործիքներ">
          <div className="media-tools-title"><span>ԳՈՐԾԻՔՆԵՐ</span><small>{tools.length}</small></div>
          {tools.map(({ id, label, detail, icon: Icon }) => (
            <button type="button" key={id} className={`media-tool ${tool === id ? 'selected' : ''}`} onClick={() => setTool(id)} aria-pressed={tool === id}>
              <span className="media-tool-icon"><Icon size={17} /></span>
              <span><b>{label}</b><small>{detail}</small></span>
            </button>
          ))}
        </aside>

        <section className="media-workspace">
          <div className="media-preview">
            {mediaUrl ? kind === 'audio' ? (
              <div className="audio-preview">
                <div className="audio-art"><Mic2 size={26} /></div>
                <div className="audio-file-name">{mediaFile.name}</div>
                <audio key={mediaUrl} controls src={mediaUrl} />
              </div>
            ) : (
              <video key={mediaUrl} controls src={mediaUrl} style={{ aspectRatio: ratio.replace(':', ' / ') }} />
            ) : (
              <div className="media-empty">
                <span className="media-empty-icon">{kind === 'audio' ? <AudioLines size={23} /> : <Film size={23} />}</span>
                <b>{kind === 'audio' ? 'Ընտրեք աուդիո ֆայլ' : 'Ընտրեք վիդեո ֆայլ'}</b>
                <span>Նախադիտումը կհայտնվի այստեղ</span>
                <label className="button button-primary media-upload"><Upload size={15} /> Բացել ֆայլ
                  <input type="file" accept={accept} onChange={onFileChange} />
                </label>
              </div>
            )}
          </div>

          {mediaFile && <div className="media-file-bar"><span>{mediaFile.name}</span><button type="button" onClick={() => { setMediaFile(null); setMediaUrl('') }}>Փոխել ֆայլը</button></div>}

          <div className="media-control-panel">
            <div className="media-panel-heading"><div><small>{kind === 'audio' ? 'ԱՈՒԴԻՈ ԳՈՐԾԻՔ' : 'ՎԻԴԵՈ ԳՈՐԾԻՔ'}</small><h2>{tools.find((item) => item.id === tool)?.label}</h2></div></div>
            {kind === 'audio' && tool === 'noise' && <div className="media-fields"><label>Մաքրման ուժգնություն<select value={noiseLevel} onChange={(event) => setNoiseLevel(event.target.value)}><option value="light">Թեթև</option><option value="medium">Միջին</option><option value="strong">Ուժեղ</option></select></label><p>Նվազեցնել ֆոնային աղմուկը, քամին և խշշոցը։</p></div>}
            {kind === 'audio' && tool === 'speed' && <div className="media-fields media-range-grid"><label>Արագություն <b>{Number(speed).toFixed(2)}×</b><input type="range" min="0.5" max="2" step="0.05" value={speed} onChange={(event) => setSpeed(event.target.value)} /></label><label>Տոնայնություն <b>{pitch > 0 ? '+' : ''}{pitch} semitone</b><input type="range" min="-12" max="12" step="1" value={pitch} onChange={(event) => setPitch(event.target.value)} /></label><label className="media-check"><input type="checkbox" defaultChecked /> Պահպանել բնական տոնայնությունը</label></div>}
            {kind === 'audio' && tool === 'fade' && <div className="media-fields media-range-grid"><label>Fade In <b>{Number(fadeIn).toFixed(1)} վրկ</b><input type="range" min="0" max="5" step="0.1" value={fadeIn} onChange={(event) => setFadeIn(event.target.value)} /></label><label>Fade Out <b>{Number(fadeOut).toFixed(1)} վրկ</b><input type="range" min="0" max="5" step="0.1" value={fadeOut} onChange={(event) => setFadeOut(event.target.value)} /></label><label className="media-check"><input type="checkbox" defaultChecked /> Հավասարեցնել ձայնի մակարդակը</label></div>}
            {kind === 'audio' && tool === 'silence' && <div className="media-fields"><label>Լռության շեմ <b>{silenceThreshold} dB</b><input type="range" min="-60" max="-20" step="1" value={silenceThreshold} onChange={(event) => setSilenceThreshold(event.target.value)} /></label><p>Կարգավորեք, թե որքան ցածր ձայնն է համարվում լռություն։</p></div>}
            {kind === 'video' && tool === 'compress' && <div className="media-fields"><label>Արտահանման որակ<select value={quality} onChange={(event) => setQuality(event.target.value)}><option value="small">Փոքր ֆայլ</option><option value="balanced">Հավասարակշռված</option><option value="high">Բարձր որակ</option></select></label><p>Փոքրացնել ֆայլի չափը՝ պահպանելով դիտման համար հարմար որակը։</p></div>}
            {kind === 'video' && tool === 'crop' && <div className="media-fields"><label>Կողմերի հարաբերակցություն<select value={ratio} onChange={(event) => setRatio(event.target.value)}><option>9:16</option><option>1:1</option><option>16:9</option></select></label><p>Ընտրված ձևաչափը կիրառվում է նախադիտման շրջանակի նկատմամբ։</p></div>}
            {kind === 'video' && tool === 'extract' && <div className="media-fields"><div className="media-choice-row"><button type="button" className="media-choice"><FileAudio2 size={17} /><span><b>Արտահանել աուդիոն</b><small>MP3</small></span></button><button type="button" className="media-choice"><Clapperboard size={17} /><span><b>Պահպանել կադրը</b><small>Thumbnail</small></span></button></div></div>}
            {kind === 'video' && tool === 'gif' && <div className="media-fields media-range-grid"><label>Սկիզբ <input type="number" min="0" step="0.1" defaultValue="0" /></label><label>Տևողություն <input type="number" min="1" max="15" step="0.5" defaultValue="3" /></label><label>Չափ<select defaultValue="medium"><option value="small">Փոքր</option><option value="medium">Միջին</option><option value="large">Մեծ</option></select></label></div>}
            {kind === 'video' && tool === 'watermark' && <div className="media-fields"><label>Վերնագիր կամ ջրանիշ<input value={watermark} onChange={(event) => setWatermark(event.target.value)} placeholder="Մուտքագրեք տեքստը" /></label><label>Դիրք<select defaultValue="bottom-right"><option value="bottom-right">Ներքևի աջ</option><option value="bottom-left">Ներքևի ձախ</option><option value="top-right">Վերևի աջ</option><option value="top-left">Վերևի ձախ</option></select></label></div>}
            <p className="media-engine-note">Գործիքի կարգավորումները ցուցադրվում են, իսկ մեդիայի մշակման շարժիչը միացվելու է հաջորդ փուլում։</p>
          </div>
        </section>
      </div>
    </div>
  )
}