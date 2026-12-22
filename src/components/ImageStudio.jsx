import { useEffect, useRef, useState } from 'react'
import { Download, ImagePlus, LayoutGrid, ShieldOff, Type, Upload, WandSparkles } from 'lucide-react'
import '../image-studio.css'

const IMAGE_TOOLS = [
  { id: 'watermark', label: 'Տեքստ / ջրանիշ', detail: 'Ավելացնել ստորագրություն կամ լոգո', icon: Type },
  { id: 'metadata', label: 'Մաքրել EXIF-ը', detail: 'Հեռացնել տեղադրության և սարքի տվյալները', icon: ShieldOff },
  { id: 'privacy', label: 'Blur / Pixelate', detail: 'Ծածկել նշված հատվածը', icon: WandSparkles },
  { id: 'collage', label: 'Կոլաժ', detail: 'Միավորել մի քանի լուսանկար', icon: LayoutGrid },
]

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => { URL.revokeObjectURL(url); resolve(image) }
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Պատկերը չհաջողվեց բացել։')) }
    image.src = url
  })
}

function coverImage(context, image, x, y, width, height) {
  const scale = Math.max(width / image.width, height / image.height)
  const sourceWidth = width / scale
  const sourceHeight = height / scale
  const sourceX = (image.width - sourceWidth) / 2
  const sourceY = (image.height - sourceHeight) / 2
  context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height)
}

function downloadCanvas(canvas, fileName) {
  canvas.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, 'image/png')
}

export function ImageStudio() {
  const canvasRef = useRef(null)
  const dragStart = useRef(null)
  const [tool, setTool] = useState('watermark')
  const [images, setImages] = useState([])
  const [logoFile, setLogoFile] = useState(null)
  const [watermarkText, setWatermarkText] = useState('')
  const [watermarkSize, setWatermarkSize] = useState(48)
  const [opacity, setOpacity] = useState(72)
  const [position, setPosition] = useState('bottom-right')
  const [privacyEffect, setPrivacyEffect] = useState('pixelate')
  const [selection, setSelection] = useState(null)
  const [notice, setNotice] = useState('')

  const primaryImage = images[0]
  const primaryName = primaryImage?.name.replace(/\.[^.]+$/, '') || 'offline-studio-image'

  useEffect(() => {
    let active = true
    const canvas = canvasRef.current
    if (!canvas || !primaryImage) return undefined

    const render = async () => {
      const context = canvas.getContext('2d')
      if (tool === 'collage') {
        const sources = await Promise.all(images.slice(0, 4).map(loadImage))
        if (!active || !sources.length) return
        canvas.width = 1200
        canvas.height = 900
        context.fillStyle = '#e8ece8'
        context.fillRect(0, 0, canvas.width, canvas.height)
        const gap = 14
        const cellWidth = (canvas.width - gap * 3) / 2
        const cellHeight = (canvas.height - gap * 3) / 2
        sources.forEach((image, index) => {
          const x = gap + (index % 2) * (cellWidth + gap)
          const y = gap + Math.floor(index / 2) * (cellHeight + gap)
          coverImage(context, image, x, y, cellWidth, cellHeight)
        })
        return
      }

      const image = await loadImage(primaryImage)
      if (!active) return
      const scale = Math.min(1, 2000 / Math.max(image.naturalWidth, image.naturalHeight))
      canvas.width = Math.round(image.naturalWidth * scale)
      canvas.height = Math.round(image.naturalHeight * scale)
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)

      if (tool === 'privacy' && selection) {
        const left = Math.max(0, Math.min(selection.x, selection.x + selection.width))
        const top = Math.max(0, Math.min(selection.y, selection.y + selection.height))
        const width = Math.min(canvas.width - left, Math.abs(selection.width))
        const height = Math.min(canvas.height - top, Math.abs(selection.height))
        if (width > 1 && height > 1) {
          context.save()
          context.beginPath()
          context.rect(left, top, width, height)
          context.clip()
          if (privacyEffect === 'blur') {
            const snapshot = document.createElement('canvas')
            snapshot.width = canvas.width
            snapshot.height = canvas.height
            snapshot.getContext('2d').drawImage(canvas, 0, 0)
            context.filter = `blur(${Math.max(8, Math.round(canvas.width / 100))}px)`
            context.drawImage(snapshot, 0, 0)
            context.filter = 'none'
          } else {
            const blockSize = Math.max(8, Math.round(canvas.width / 90))
            const tiny = document.createElement('canvas')
            tiny.width = Math.max(1, Math.ceil(width / blockSize))
            tiny.height = Math.max(1, Math.ceil(height / blockSize))
            const tinyContext = tiny.getContext('2d')
            tinyContext.drawImage(canvas, left, top, width, height, 0, 0, tiny.width, tiny.height)
            context.imageSmoothingEnabled = false
            context.drawImage(tiny, 0, 0, tiny.width, tiny.height, left, top, width, height)
            context.imageSmoothingEnabled = true
          }
          context.restore()
        }
      }

      if (tool === 'watermark') {
        const margin = Math.max(18, canvas.width * 0.035)
        const fontSize = Math.max(16, canvas.width * (watermarkSize / 1600))
        context.globalAlpha = opacity / 100
        context.fillStyle = '#ffffff'
        context.strokeStyle = '#111111'
        context.lineWidth = Math.max(2, fontSize / 12)
        context.font = `600 ${fontSize}px sans-serif`
        context.textBaseline = 'middle'
        const textWidth = context.measureText(watermarkText).width
        const x = position.endsWith('left') ? margin : canvas.width - margin - textWidth
        const y = position.startsWith('top') ? margin + fontSize / 2 : canvas.height - margin - fontSize / 2
        if (watermarkText) {
          context.strokeText(watermarkText, x, y)
          context.fillText(watermarkText, x, y)
        }
        if (logoFile) {
          const logo = await loadImage(logoFile)
          if (active) {
            const logoHeight = Math.min(canvas.height * 0.18, fontSize * 2.2)
            const logoWidth = logoHeight * logo.width / logo.height
            const logoX = position.endsWith('left') ? margin : canvas.width - margin - logoWidth
            const logoY = position.startsWith('top')
              ? margin + (watermarkText ? fontSize + 8 : 0)
              : canvas.height - margin - logoHeight - (watermarkText ? fontSize + 8 : 0)
            context.drawImage(logo, logoX, logoY, logoWidth, logoHeight)
          }
        }
        context.globalAlpha = 1
      }
    }

    render().catch(() => setNotice('Ֆայլերից մեկը չի աջակցվում կամ վնասված է։'))
    return () => { active = false }
  }, [images, logoFile, opacity, position, primaryImage, privacyEffect, selection, tool, watermarkSize, watermarkText])

  const chooseImages = (event) => {
    const chosen = [...(event.target.files || [])].filter((file) => file.type.startsWith('image/'))
    if (chosen.length) {
      setImages(tool === 'collage' ? chosen.slice(0, 4) : chosen.slice(0, 1))
      setSelection(null)
      setNotice('')
    }
    event.target.value = ''
  }

  const getCanvasPoint = (event) => {
    const bounds = canvasRef.current.getBoundingClientRect()
    return {
      x: (event.clientX - bounds.left) * canvasRef.current.width / bounds.width,
      y: (event.clientY - bounds.top) * canvasRef.current.height / bounds.height,
    }
  }

  const beginSelection = (event) => {
    if (tool !== 'privacy') return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStart.current = getCanvasPoint(event)
    setSelection({ ...dragStart.current, width: 0, height: 0 })
  }

  const finishSelection = (event) => {
    if (!dragStart.current) return
    const point = getCanvasPoint(event)
    const nextSelection = { ...dragStart.current, width: point.x - dragStart.current.x, height: point.y - dragStart.current.y }
    dragStart.current = null
    if (Math.abs(nextSelection.width) > 2 && Math.abs(nextSelection.height) > 2) setSelection(nextSelection)
  }

  const selectTool = (nextTool) => {
    setTool(nextTool)
    setSelection(null)
    setNotice('')
  }

  const exportImage = () => {
    if (!canvasRef.current || !images.length) return
    downloadCanvas(canvasRef.current, `${primaryName}-${tool === 'collage' ? 'collage' : 'edited'}.png`)
    setNotice(tool === 'metadata' ? 'Պահպանվեց PNG տարբերակը՝ առանց սկզբնական EXIF մետատվյալների։' : 'Պատկերը ներբեռնվեց։')
  }

  const currentTool = IMAGE_TOOLS.find((item) => item.id === tool)

  return (
    <div className="image-page">
      <header className="image-heading"><div><p className="eyebrow">ՏԵՂԱՅԻՆ ՊԱՏԿԵՐՆԵՐԻ ՄՇԱԿՈՒՄ</p><h1>Պատկերի <span>ստուդիա</span></h1><p>Փոփոխությունները կատարվում են այս սարքի բրաուզերում։</p></div>
        <label className="button button-primary image-open-button"><Upload size={15} /> Ընտրել պատկեր{tool === 'collage' ? 'ներ' : ''}<input type="file" accept="image/*" multiple={tool === 'collage'} onChange={chooseImages} /></label>
      </header>
      <div className="image-layout">
        <aside className="image-tool-list" aria-label="Պատկերի գործիքներ">
          <div className="image-tool-title">ԳՈՐԾԻՔՆԵՐ <small>04</small></div>
          {IMAGE_TOOLS.map(({ id, label, detail, icon: Icon }) => <button type="button" key={id} className={`image-tool ${tool === id ? 'selected' : ''}`} onClick={() => selectTool(id)} aria-pressed={tool === id}><span><Icon size={17} /></span><span><b>{label}</b><small>{detail}</small></span></button>)}
          <div className="image-privacy-note"><ShieldOff size={15} /><span>Ֆայլերը չեն ուղարկվում սերվեր։</span></div>
        </aside>
        <section className="image-editor">
          <div className={`image-canvas-stage ${tool === 'privacy' ? 'selection-mode' : ''}`}>
            {images.length ? <canvas ref={canvasRef} onPointerDown={beginSelection} onPointerUp={finishSelection} aria-label="Պատկերի նախադիտում" /> : <div className="image-empty"><ImagePlus size={27} /><b>Սկսելու համար ընտրեք պատկեր</b><span>{tool === 'collage' ? 'Ընտրեք մինչև 4 պատկեր ցանցային կոլաժի համար։' : 'Նախադիտումն ու գործիքները աշխատում են տեղային։'}</span><label className="button button-outline image-empty-button"><Upload size={15} /> Բացել պատկեր<input type="file" accept="image/*" multiple={tool === 'collage'} onChange={chooseImages} /></label></div>}
          </div>
          {images.length > 0 && <div className="image-file-list"><span>{tool === 'collage' ? `${images.length} պատկեր ընտրված է` : images[0].name}</span><button type="button" onClick={() => { setImages([]); setLogoFile(null); setSelection(null); setNotice('') }}>Մաքրել</button></div>}
          <div className="image-settings">
            <div className="image-settings-heading"><div><small>ՊԱՏԿԵՐԻ ԳՈՐԾԻՔ</small><h2>{currentTool.label}</h2></div><button type="button" className="button button-primary image-export" onClick={exportImage} disabled={!images.length}><Download size={15} /> Արտահանել PNG</button></div>
            {tool === 'watermark' && <div className="image-control-grid"><label>Տեքստ<input value={watermarkText} onChange={(event) => setWatermarkText(event.target.value)} placeholder="Ստորագրություն կամ վերնագիր" /></label><label>Դիրք<select value={position} onChange={(event) => setPosition(event.target.value)}><option value="bottom-right">Ներքևի աջ</option><option value="bottom-left">Ներքևի ձախ</option><option value="top-right">Վերևի աջ</option><option value="top-left">Վերևի ձախ</option></select></label><label>Չափ <b>{watermarkSize}px</b><input type="range" min="20" max="100" value={watermarkSize} onChange={(event) => setWatermarkSize(Number(event.target.value))} /></label><label>Թափանցիկություն <b>{opacity}%</b><input type="range" min="10" max="100" value={opacity} onChange={(event) => setOpacity(Number(event.target.value))} /></label><label className="image-logo-field">Լոգո<input type="file" accept="image/*" onChange={(event) => setLogoFile(event.target.files?.[0] || null)} /></label></div>}
            {tool === 'metadata' && <div className="image-info-row"><ShieldOff size={18} /><div><b>Արտահանումը հեռացնում է EXIF մետատվյալները</b><p>Պատկերը վերակոդավորվում է PNG-ի, առանց սկզբնական տեսախցիկի, ամսաթվի և GPS տվյալների։</p></div></div>}
            {tool === 'privacy' && <div className="image-control-grid privacy-controls"><label>Ծածկման եղանակ<select value={privacyEffect} onChange={(event) => setPrivacyEffect(event.target.value)}><option value="pixelate">Փիքսելացնել</option><option value="blur">Լղոզել</option></select></label><p>Քաշեք պատկերի վրա՝ զգայուն հատվածը նշելու համար։</p><button type="button" className="button button-quiet" onClick={() => setSelection(null)} disabled={!selection}>Մաքրել նշված հատվածը</button></div>}
            {tool === 'collage' && <div className="image-info-row"><LayoutGrid size={18} /><div><b>2 × 2 ցանց</b><p>Ընտրեք մինչև 4 լուսանկար։ Լուսանկարները կտեղավորվեն հավասար բջիջներում՝ պահպանելով կադրի լրացումը։</p><label className="button button-outline collage-add"><ImagePlus size={15} /> Ընտրել լուսանկարներ<input type="file" accept="image/*" multiple onChange={chooseImages} /></label></div></div>}
            {notice && <p className="image-status" role="status">{notice}</p>}
          </div>
        </section>
      </div>
    </div>
  )
}