import { useCallback, useEffect, useRef, useState } from 'react'
import { DesktopStudio } from './components/DesktopStudio'
import { MobileStudio } from './components/MobileStudio'
import { PinLockScreen } from './components/LocalSecurity'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import './App.css'
import './home.css'
import './responsive.css'
import './spellcheck.css'

const DB_NAME = 'offline-studio-v10'
const DB_VERSION = 2
const FILE_STORE = 'files'
const CONFIG_STORE = 'config'
const FOLDER_STORE = 'folders'
const FILE_CATEGORIES = [
  { id: 'Word', label: 'Word', kinds: ['Word'] },
  { id: 'PDF', label: 'PDF', kinds: ['PDF'] },
  { id: 'Excel', label: 'Excel', kinds: ['Excel'] },
]
const PAPER_SIZES = {
  A0: { label: 'A0', width: 841, height: 1189 },
  A1: { label: 'A1', width: 594, height: 841 },
  A2: { label: 'A2', width: 420, height: 594 },
  A3: { label: 'A3', width: 297, height: 420 },
  A4: { label: 'A4', width: 210, height: 297 },
  A5: { label: 'A5', width: 148, height: 210 },
  A6: { label: 'A6', width: 105, height: 148 },
  B5: { label: 'B5', width: 176, height: 250 },
  Letter: { label: 'Letter', width: 216, height: 279 },
  Legal: { label: 'Legal', width: 216, height: 356 },
  Tabloid: { label: 'Tabloid', width: 279, height: 432 },
  Executive: { label: 'Executive', width: 184, height: 267 },
}

function parsePageRange(value, pageCount) {
  const normalized = value.trim().toLowerCase()
  if (!normalized || normalized === 'all' || normalized === 'բոլորը') {
    return Array.from({ length: pageCount }, (_, index) => index + 1)
  }
  const pages = new Set()
  for (const part of normalized.split(',')) {
    const match = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/)
    if (!match) return null
    const start = Number(match[1])
    const end = Number(match[2] || match[1])
    if (start < 1 || end < start || end > pageCount) return null
    for (let page = start; page <= end; page += 1) pages.add(page)
  }
  return [...pages].sort((a, b) => a - b)
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(FILE_STORE)) database.createObjectStore(FILE_STORE, { keyPath: 'id' })
      if (!database.objectStoreNames.contains(CONFIG_STORE)) database.createObjectStore(CONFIG_STORE, { keyPath: 'key' })
      if (!database.objectStoreNames.contains(FOLDER_STORE)) database.createObjectStore(FOLDER_STORE, { keyPath: 'path' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function storeRequest(storeName, mode, action) {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, mode)
    const request = action(transaction.objectStore(storeName))
    let result
    request.onsuccess = () => { result = request.result }
    request.onerror = () => reject(request.error)
    transaction.oncomplete = () => { database.close(); resolve(result) }
    transaction.onerror = () => { database.close(); reject(transaction.error) }
  })
}

const putFile = (file) => storeRequest(FILE_STORE, 'readwrite', (store) => store.put(file))
const getFile = (id) => storeRequest(FILE_STORE, 'readonly', (store) => store.get(id))
const listFiles = () => storeRequest(FILE_STORE, 'readonly', (store) => store.getAll())
const deleteFile = (id) => storeRequest(FILE_STORE, 'readwrite', (store) => store.delete(id))
const putFolder = (folder) => storeRequest(FOLDER_STORE, 'readwrite', (store) => store.put(folder))
const listFolders = () => storeRequest(FOLDER_STORE, 'readonly', (store) => store.getAll())
const deleteFolder = (path) => storeRequest(FOLDER_STORE, 'readwrite', (store) => store.delete(path))
const getConfig = (key) => storeRequest(CONFIG_STORE, 'readonly', (store) => store.get(key))
const setConfig = (key, value) => storeRequest(CONFIG_STORE, 'readwrite', (store) => store.put({ key, value }))
const removeConfig = (key) => storeRequest(CONFIG_STORE, 'readwrite', (store) => store.delete(key))

function classifyFile(file) {
  const ext = file.name.split('.').pop()?.toLowerCase()
  if (ext === 'pdf') return 'PDF'
  if (['png'].includes(ext)) return 'PNG'
  if (['jpg', 'jpeg'].includes(ext)) return 'JPG'
  if (['docx', 'doc'].includes(ext)) return 'Word'
  if (['xlsx', 'xls'].includes(ext)) return 'Excel'
  return 'Փաստաթուղթ'
}

function formatBytes(bytes = 0) {
  if (!bytes) return '0 Բ'
  const units = ['Բ', 'ԿԲ', 'ՄԲ', 'ԳԲ']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`
}

async function hashPin(pin, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const saltBytes = Uint8Array.from(salt.match(/.{2}/g), (byte) => Number.parseInt(byte, 16))
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations: 210000 }, key, 256)
  return [...new Uint8Array(bits)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

const randomSalt = () => [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, '0')).join('')

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function blobFromRecord(record) {
  if (record.blob instanceof Blob) return record.blob
  if (record.file instanceof Blob) return record.file
  if (record.buffer instanceof Blob) return record.buffer
  if (record.buffer instanceof ArrayBuffer || ArrayBuffer.isView(record.buffer)) {
    return new Blob([record.buffer], { type: record.type || 'application/octet-stream' })
  }
  return null
}

function createFileId() {
  const cryptoApi = globalThis.crypto
  if (typeof cryptoApi?.randomUUID === 'function') return cryptoApi.randomUUID()

  const bytes = new Uint8Array(16)
  if (typeof cryptoApi?.getRandomValues === 'function') cryptoApi.getRandomValues(bytes)
  else bytes.forEach((_, index) => { bytes[index] = Math.floor(Math.random() * 256) })
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

function createSafeFileUrl(blob) {
  return URL.createObjectURL(blob)
}

function revokeFileUrl(url) {
  if (!url?.startsWith('blob:')) return
  try { URL.revokeObjectURL(url) } catch { }
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])
}

function paginateDocxPages(container) {
  const wrapper = container.querySelector('.docx-wrapper')
  if (!wrapper) return { count: 1, observer: null }

  const sourcePages = [...wrapper.querySelectorAll(':scope > section.docx')]
  if (!sourcePages.length) return { count: 1, observer: null }

  wrapper.style.setProperty('display', 'flex', 'important')
  wrapper.style.setProperty('flex-direction', 'column', 'important')
  wrapper.style.setProperty('align-items', 'center', 'important')
  wrapper.style.setProperty('gap', '16px', 'important')
  wrapper.style.setProperty('width', '100%', 'important')
  wrapper.style.setProperty('padding', '0', 'important')
  wrapper.style.setProperty('box-sizing', 'border-box', 'important')

  const isHeadingBlock = (block) => {
    if (/^H[1-6]$/.test(block.tagName) || /heading/i.test(String(block.className))) return true
    const textLength = block.textContent.trim().length
    if (!textLength) return false
    const boldLength = [...block.querySelectorAll('strong, b, [style*="font-weight"]')]
      .filter((run) => run.style.fontWeight === 'bold' || Number.parseInt(run.style.fontWeight || getComputedStyle(run).fontWeight, 10) >= 600)
      .reduce((length, run) => length + run.textContent.trim().length, 0)
    return boldLength / textLength >= 0.65
  }

  const groupsFor = (blocks) => {
    const groups = []
    for (let index = 0; index < blocks.length; index += 1) {
      const group = [blocks[index]]
      if (isHeadingBlock(blocks[index]) && index + 1 < blocks.length) {
        let next = index + 1
        while (next < blocks.length && !blocks[next].textContent.trim()) {
          group.push(blocks[next])
          next += 1
        }
        if (next < blocks.length) group.push(blocks[next])
        index = next
      }
      groups.push(group)
    }
    return groups
  }

  const paginatedPages = []
  for (const sourcePage of sourcePages) {
    const computed = getComputedStyle(sourcePage)
    const pageWidth = sourcePage.style.width || computed.width || '210mm'
    const pagePadding = sourcePage.style.padding || computed.padding
    const pageHeight = sourcePage.style.height && sourcePage.style.height !== 'auto'
      ? sourcePage.style.height
      : sourcePage.style.minHeight || computed.minHeight || '297mm'
    sourcePage.style.setProperty('width', pageWidth, 'important')
    sourcePage.style.setProperty('min-width', pageWidth, 'important')
    sourcePage.style.setProperty('max-width', 'none', 'important')
    sourcePage.style.setProperty('height', pageHeight, 'important')
    sourcePage.style.setProperty('padding', pagePadding, 'important')
    sourcePage.style.setProperty('margin', '0', 'important')

    const originalChildren = [...sourcePage.childNodes]
    const articles = originalChildren.filter((child) => child.nodeType === Node.ELEMENT_NODE && child.tagName === 'ARTICLE')
    if (!articles.length || sourcePage.scrollHeight <= sourcePage.clientHeight + 1) {
      paginatedPages.push(sourcePage)
      continue
    }

    const blocksByArticle = articles.map((article) => [...article.children])
    const groupsByArticle = blocksByArticle.map(groupsFor)
    const template = sourcePage.cloneNode(false)
    const deferredChildren = []
    const pageList = []

    const createPage = (reuseSourcePage = false) => {
      const page = reuseSourcePage ? sourcePage : template.cloneNode(false)
      if (!reuseSourcePage) wrapper.append(page)
      page.replaceChildren()
      const pageArticles = []
      originalChildren.forEach((child) => {
        const articleIndex = articles.indexOf(child)
        if (articleIndex >= 0) {
          const article = reuseSourcePage ? child : child.cloneNode(false)
          article.replaceChildren()
          page.append(article)
          pageArticles[articleIndex] = article
        } else if (child.nodeType === Node.ELEMENT_NODE && /^(HEADER|FOOTER)$/.test(child.tagName)) {
          page.append(reuseSourcePage ? child : child.cloneNode(true))
        } else if (child.nodeType === Node.ELEMENT_NODE && /footnote|endnote/i.test(String(child.className))) {
          if (!deferredChildren.includes(child)) deferredChildren.push(child)
        } else if (reuseSourcePage) {
          page.append(child)
        }
      })
      const current = { page, articles: pageArticles, hasContent: false }
      pageList.push(current)
      return current
    }

    const exceedsPage = (currentPage, articleIndex) => {
      const article = currentPage.articles[articleIndex]
      const pageStyle = getComputedStyle(currentPage.page)
      const availableHeight = currentPage.page.clientHeight - article.offsetTop - (Number.parseFloat(pageStyle.paddingBottom) || 0)
      return article.scrollHeight > availableHeight + 1
    }

    let currentPage = createPage(true)
    for (let articleIndex = 0; articleIndex < articles.length; articleIndex += 1) {
      const groups = groupsByArticle[articleIndex]
      for (const group of groups) {
        const targetArticle = currentPage.articles[articleIndex]
        group.forEach((block) => targetArticle.append(block))

        if (!exceedsPage(currentPage, articleIndex) || !currentPage.hasContent) {
          currentPage.hasContent = true
          continue
        }

        group.forEach((block) => block.remove())
        currentPage = createPage()
        group.forEach((block) => currentPage.articles[articleIndex].append(block))
        currentPage.hasContent = true
      }
    }

    deferredChildren.forEach((child) => pageList[pageList.length - 1].page.append(child))
    paginatedPages.push(...pageList.map(({ page }) => page))
  }

  paginatedPages.forEach((page) => wrapper.append(page))

  const pageMetrics = paginatedPages.map((page) => {
    page.style.setProperty('margin', '0', 'important')
    page.style.setProperty('flex', '0 0 auto', 'important')
    page.style.setProperty('transform-origin', 'top center', 'important')
    page.style.setProperty('transform', 'scale(1)', 'important')
    const width = page.offsetWidth
    const height = page.offsetHeight
    return { page, width, height }
  })

  const scalePages = () => {
    const availableWidth = container.clientWidth - 24
    if (availableWidth <= 0) return

    pageMetrics.forEach(({ page, width, height }) => {
      const scale = Math.min(1, availableWidth / width)
      page.style.setProperty('transform', `scale(${scale})`, 'important')
      page.style.setProperty('margin-bottom', `${height * (scale - 1)}px`, 'important')
    })
  }

  const observer = new ResizeObserver(scalePages)
  observer.observe(container)
  scalePages()

  return { count: pageMetrics.length, observer }
}

const SPELLING_DICTIONARY = {
  hy: new Set('և որ է չի կարող անել ունի մեր այս ձեր պետք թվական թվականից փաստաթուղթ աշխատանք աշխատանքի աշխատել հաշիվ համար անուն քաղաք տուն դպրոց համալսարան լաբորատոր լաբորատորիայի լաբորատորիայով ուսուցիչ աշակերտ աշակերտի աշակերտներին համակարգ համակարգեր համակարգի համակարգը համակարգերի համակարգիչ ծրագիր ստեղծում ստեղծել ստեղծված գիտություն լեզու սխալ ճիշտ տեքստ էջ տող լուսանկար պատկեր պատուհան համացանց հիշողություն հիշողության անվտանգության անվտանգություն գաղտնաբառ պահպանել բացել պահպանված պայթյունավտանգ պայթյունավտանգություն պայթյունավտանգության պայթյունավտանգությունը պայթունավտանգություն պայթունավտանգության պայթունավտանգությունը չափազանց մեծ փոքր լավ վատ արագ դանդաղ բոլոր ամբողջ մեկ ուրիշ նման այստեղ հիմա այսօր երեկը վաղը'.split(' ')),
  ru: new Set('и или но не что как где когда он она они мы вы этот эта для на из по работа документ слово текст система компьютер программа язык пароль защита память сохранить открыть создать файл страница строка учебник школа университет лаборатория учитель ученик'.split(' ')),
  en: new Set('and or but not what how when he she they we you this that for from with into about work document word text system computer program language password security memory save open create file page line school university laboratory teacher student correct incorrect spelling'.split(' ')),
}

const COMMON_TYPOS = {
  hy: { լաբորատուր: 'լաբորատոր', համակարիգ: 'համակարգիչ', ծրագրեը: 'ծրագիրը', ուսեսցի: 'ուսուցչի', պայթանավտանգ: 'պայթյունավտանգ', պայթանավտանգություն: 'պայթյունավտանգություն', պայթանավտանգության: 'պայթյունավտանգության', պայթնավտանգության: 'պայթյունավտանգության', պայթունավտանության: 'պայթյունավտանգության' },
  ru: { лоборатория: 'лаборатория', компьютерр: 'компьютер', программма: 'программа', документт: 'документ', учитиль: 'учитель', станица: 'страница' },
  en: { labaratory: 'laboratory', labortory: 'laboratory', teh: 'the', adnd: 'and', recieve: 'receive', documnet: 'document', programm: 'program', studnet: 'student', tehre: 'there' },
}

const ARMENIAN_INFLECTIONS = ['ություններից', 'ությունների', 'ությունները', 'ություններ', 'ությունը', 'ության', 'ություն', 'ներին', 'ները', 'ների', 'երից', 'երով', 'ում', 'ից', 'ով', 'ը', 'ի']

function normalizeSpellingForm(word, languageCode) {
  const normalized = word.toLocaleLowerCase(languageCode === 'hy' ? 'hy' : undefined)
  if (languageCode !== 'hy') return normalized
  const ending = ARMENIAN_INFLECTIONS.find((suffix) => normalized.endsWith(suffix) && normalized.length > suffix.length)
  return ending ? normalized.slice(0, -ending.length) : normalized
}

function findSpellingSuggestion(word, languageCode) {
  const normalized = word.toLocaleLowerCase(languageCode === 'hy' ? 'hy' : undefined)
  if (SPELLING_DICTIONARY[languageCode]?.has(normalized)) return null
  const suggestion = (COMMON_TYPOS[languageCode] || {})[normalized]
  if (!suggestion) return null
  if (normalizeSpellingForm(normalized, languageCode) === normalizeSpellingForm(suggestion, languageCode)) return null
  return suggestion
}

const UI_TEXT = {
  hy: { home: 'Գլխավոր', homePanel: 'Գլխավոր վահանակ', documents: 'Փաստաթղթեր', newDocument: 'Նոր փաստաթուղթ', security: 'Անվտանգություն', securityAndSettings: 'Անվտանգություն և Կարգավորումներ', settings: 'Կարգավորումներ', localStorage: 'Տեղային պահոց', storageText: 'Պահվում է միայն սարքում՝ IndexedDB-ում։', desktopMode: 'Դեսկթոփ ռեժիմ', check: 'Ստուգել', checkReport: 'Ուղղագրության հաշվետվություն', noErrors: 'Սխալ բառ չի հայտնաբերվել', language: 'Լեզու', languageHint: 'Ընտրեք ինտերֆեսի լեզուն։', edit: 'Խմբագրել', finishEditing: 'Ավարտել խմբագրումը', print: 'Տպել / PDF', openFile: 'Բացել ֆայլ', close: 'Փակել', search: 'Որոնել', archive: 'ԱՐԽԻՎ', files: 'Ֆայլեր', reader: 'Ընթերցող', list: 'Ցանկ', menu: 'Մենյու', pagePreview: 'Էջերի նախադիտում', zoom: 'Մասշտաբ', page: 'Էջ', line: 'Տող', pagesOf: 'էջերից', homeEyebrow: 'ԱՆՑԱՆՑԻՑ ԱՆԿԱԽ ՓԱՍՏԱԹՂԹԱՅԻՆ ՍՏՈՒԴԻԱ', homeTitle: 'Աշխատեք ձեր փաստաթղթերի հետ՝', homeAccent: 'ձեր պայմաններով։', homeText: 'Offline Studio-ն մեկ հանգիստ և անվտանգ միջավայր է՝ փաստաթղթեր դիտելու, խմբագրելու և ստեղծելու համար։ Ձեր աշխատանքային ֆայլերը մնում են այս սարքում և հասանելի են նաև առանց ինտերնետի։', localStorageTitle: 'Տեղային պահոց', localStorageText: 'Ֆայլերը պահպանվում են ձեր սարքում՝ առանց ամպային փոխանցման։', workspaceTitle: 'Միասնական աշխատատարածք', workspaceText: 'Word, PDF, Excel և պատկերներ՝ մեկ ընթեռնելի միջավայրում։', offlineTitle: 'Պատրաստ՝ անցանց աշխատանքի', offlineText: 'Բացեք և կառավարեք ձեր ֆայլերը՝ նույնիսկ առանց ցանցային կապի։' },
  ru: { home: 'Главная', homePanel: 'Главная панель', documents: 'Документы', newDocument: 'Новый документ', security: 'Безопасность', securityAndSettings: 'Безопасность и настройки', settings: 'Настройки', localStorage: 'Локальное хранилище', storageText: 'Данные хранятся только на этом устройстве в IndexedDB.', desktopMode: 'Режим компьютера', check: 'Проверить', checkReport: 'Отчет по орфографии', noErrors: 'Ошибки не найдены', language: 'Язык', languageHint: 'Выберите язык интерфейса.', edit: 'Редактировать', finishEditing: 'Завершить редактирование', print: 'Печать / PDF', openFile: 'Открыть файл', close: 'Закрыть', search: 'Поиск', archive: 'АРХИВ', files: 'Файлы', reader: 'Чтение', list: 'Список', menu: 'Меню', pagePreview: 'Просмотр страниц', zoom: 'Масштаб', page: 'Страница', line: 'Строка', pagesOf: 'из', homeEyebrow: 'ОФИСՆԱՅԻ ՍՏՈՒԴԻԱ', homeTitle: 'Работайте с документами', homeAccent: 'на своих условиях.', homeText: 'Offline Studio — спокойная и безопасная среда для просмотра, редактирования и создания документов. Файлы остаются на этом устройстве и доступны без интернета.', localStorageTitle: 'Локальное хранилище', localStorageText: 'Файлы сохраняются на вашем устройстве без облачной передачи.', workspaceTitle: 'Единое рабочее пространство', workspaceText: 'Word, PDF, Excel и изображения в одном удобном интерфейсе.', offlineTitle: 'Готово к автономной работе', offlineText: 'Открывайте и управляйте файлами даже без сетевого подключения.' },
  en: { home: 'Home', homePanel: 'Home panel', documents: 'Documents', newDocument: 'New document', security: 'Security', securityAndSettings: 'Security and settings', settings: 'Settings', localStorage: 'Local storage', storageText: 'Data is stored only on this device in IndexedDB.', desktopMode: 'Desktop mode', check: 'Check', checkReport: 'Spell-check report', noErrors: 'No spelling errors found', language: 'Language', languageHint: 'Choose the interface language.', edit: 'Edit', finishEditing: 'Finish editing', print: 'Print / PDF', openFile: 'Open file', close: 'Close', search: 'Search', archive: 'ARCHIVE', files: 'Files', reader: 'Reader', list: 'List', menu: 'Menu', pagePreview: 'Page preview', zoom: 'Zoom', page: 'Page', line: 'Line', pagesOf: 'of', homeEyebrow: 'OFFLINE DOCUMENT STUDIO', homeTitle: 'Work with your documents', homeAccent: 'on your terms.', homeText: 'Offline Studio is a calm, secure workspace for viewing, editing, and creating documents. Your files remain on this device and are available offline.', localStorageTitle: 'Local storage', localStorageText: 'Files stay on your device with no cloud transfer.', workspaceTitle: 'Unified workspace', workspaceText: 'Word, PDF, Excel, and images in one readable environment.', offlineTitle: 'Ready for offline work', offlineText: 'Open and manage your files even without an internet connection.' },
}

export default function App() {
  const [activeView, setActiveView] = useState('home')
  const [menuOpen, setMenuOpen] = useState(false)
  const [fileDrawerOpen, setFileDrawerOpen] = useState(false)
  const [files, setFiles] = useState([])
  const [folders, setFolders] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [selectedFile, setSelectedFile] = useState(null)
  const [renamingId, setRenamingId] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const [openFileMenuId, setOpenFileMenuId] = useState(null)
  const [openCategories, setOpenCategories] = useState({})
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [pageCount, setPageCount] = useState(1)
  const [previewPage, setPreviewPage] = useState(1)
  const [pageRange, setPageRange] = useState('all')
  const [copies, setCopies] = useState(1)
  const [paperSize, setPaperSize] = useState('A4')
  const [editing, setEditing] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [pinHash, setPinHash] = useState('')
  const [locked, setLocked] = useState(false)
  const [pinInput, setPinInput] = useState('')
  const [pinSetup, setPinSetup] = useState('')
  const [securityReady, setSecurityReady] = useState(false)
  const [securityMessage, setSecurityMessage] = useState('')
  const [resourceMemory, setResourceMemory] = useState(0)
  const [textContent, setTextContent] = useState('')
  const [newDocTitle, setNewDocTitle] = useState('')
  const [newDocText, setNewDocText] = useState('')
  const [newDocOutputFormat, setNewDocOutputFormat] = useState('docx')
  const [newDocFormat, setNewDocFormat] = useState(() => localStorage.getItem('offline-studio-default-paper') || 'A4')
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [fileCategory, setFileCategory] = useState('all')
  const [findOpen, setFindOpen] = useState(false)
  const [findMode, setFindMode] = useState('find')
  const [findQuery, setFindQuery] = useState('')
  const [replaceQuery, setReplaceQuery] = useState('')
  const [goToPage, setGoToPage] = useState('1')
  const [findIndex, setFindIndex] = useState(0)
  const [findCount, setFindCount] = useState(0)
  const [isMobileDevice, setIsMobileDevice] = useState(window.innerWidth <= 768)
  const [language, setLanguage] = useState(() => localStorage.getItem('offline-studio-language') || 'hy')
  const [theme, setTheme] = useState(() => localStorage.getItem('offline-studio-theme') || 'dark')
  const [defaultPaper, setDefaultPaper] = useState(() => localStorage.getItem('offline-studio-default-paper') || 'A4')
  const [previewLayout, setPreviewLayout] = useState(() => localStorage.getItem('offline-studio-preview-layout') || 'single')
  const [previewZoom, setPreviewZoom] = useState(() => Number(localStorage.getItem('offline-studio-preview-zoom')) || 85)
  const [spellRedUnderline, setSpellRedUnderline] = useState(() => localStorage.getItem('offline-studio-spell-underline') !== 'false')
  const [spellUnderlineEditing, setSpellUnderlineEditing] = useState(() => localStorage.getItem('offline-studio-spell-editing') === 'true')
  const [spellResults, setSpellResults] = useState([])
  const [spellChecking, setSpellChecking] = useState(false)
  const [spellReportOpen, setSpellReportOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [pagePreviewOpen, setPagePreviewOpen] = useState(false)
  const [previewIndex, setPreviewIndex] = useState(1)

  const memoryFilesRef = useRef(new Map())
  const objectUrlsRef = useRef(new Map())
  const viewerRef = useRef(null)
  const previewRef = useRef(null)
  const fileMenuRef = useRef(null)
  const fileInputRef = useRef(null)
  const directoryInputRef = useRef(null)

  useEffect(() => {
    if (!pagePreviewOpen || !selectedId || !previewRef.current || !viewerRef.current) return
    const sourcePages = [
      ...viewerRef.current.querySelectorAll('.docx-wrapper > section.docx, .paper-page'),
    ]
    const stage = previewRef.current
    stage.replaceChildren()
    const pagesToShow = previewLayout === 'spread'
      ? sourcePages.slice(previewIndex - 1, previewIndex + 1)
      : sourcePages.slice(previewIndex - 1, previewIndex)
    const sheets = pagesToShow.map((sourcePage) => {
      const sheet = document.createElement('div')
      sheet.className = 'word-preview-sheet'
      const page = sourcePage.cloneNode(true)
      page.setAttribute('contenteditable', 'false')
      page.querySelectorAll('[contenteditable]').forEach((element) => element.setAttribute('contenteditable', 'false'))
      page.style.setProperty('position', 'absolute', 'important')
      page.style.setProperty('top', '0', 'important')
      page.style.setProperty('left', '0', 'important')
      page.style.setProperty('margin', '0', 'important')
      page.style.removeProperty('transform')
      sheet.append(page)
      stage.append(sheet)
      return sheet
    })
    const scaleSheets = () => {
      const gap = previewLayout === 'spread' ? 18 : 0
      const style = getComputedStyle(stage)
      const horizontalPadding = Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight)
      const verticalPadding = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom)
      const availableWidth = Math.max(0, (stage.clientWidth - horizontalPadding - gap * (sheets.length - 1)) / Math.max(sheets.length, 1))
      const availableHeight = Math.max(0, stage.clientHeight - verticalPadding)
      sheets.forEach((sheet) => {
        const page = sheet.firstElementChild
        if (!page) return
        const width = page.offsetWidth
        const height = page.offsetHeight
        if (!width || !height) return
        const scale = Math.min(previewZoom / 100, availableWidth / width, availableHeight / height)
        sheet.style.width = `${width * scale}px`
        sheet.style.height = `${height * scale}px`
        page.style.setProperty('transform-origin', 'top left', 'important')
        page.style.setProperty('transform', `scale(${scale})`, 'important')
      })
    }
    scaleSheets()
    const observer = new ResizeObserver(scaleSheets)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [pagePreviewOpen, selectedId, busy, previewIndex, previewLayout, previewZoom, pageCount])

  useEffect(() => {
    const handleResize = () => setIsMobileDevice(window.innerWidth <= 768)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const refreshFiles = useCallback(async () => {
    let storedRecords = []
    try { storedRecords = await listFiles() } catch (error) { console.warn(error) }
    const recordsById = new Map(storedRecords.map((r) => [r.id, r]))
    for (const [id, r] of memoryFilesRef.current) recordsById.set(id, r)
    const records = [...recordsById.values()]
    records.sort((a, b) => b.addedAt - a.addedAt)
    setFiles(records)
  }, [])

  const refreshFolders = useCallback(async () => {
    try { setFolders(await listFolders()) } catch (error) { console.warn(error) }
  }, [])

  const saveFileRecord = async (record) => {
    const persistedRecord = { ...record }
    delete persistedRecord.fileUrl
    await putFile(persistedRecord)
    memoryFilesRef.current.set(record.id, record)
  }

  const getFileUrl = async (record) => {
    const currentUrl = objectUrlsRef.current.get(record.id)
    if (currentUrl) return currentUrl
    const blob = blobFromRecord(record)
    if (!blob) throw new Error(`Stored file has no readable data: ${record.name}`)
    const fileUrl = createSafeFileUrl(blob)
    objectUrlsRef.current.set(record.id, fileUrl)
    return fileUrl
  }

  useEffect(() => {
    refreshFiles().catch(() => { })
    refreshFolders().catch(() => { })
  }, [refreshFiles, refreshFolders])

  useEffect(() => {
    let active = true
    getConfig('pin').then((record) => {
      if (!active) return
      const config = record?.value || null
      setPinHash(config)
      setLocked(Boolean(config))
    }).catch((error) => {
      console.warn(error)
    }).finally(() => {
      if (active) setSecurityReady(true)
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    setSpellResults([])
    setSpellReportOpen(false)
    if (!selectedId) {
      setSelectedFile(null)
      setTextContent('')
      setPageCount(1)
      setBusy(false)
      viewerRef.current?.replaceChildren()
      return
    }
    let cancelled = false
    let pageResizeObserver = null
    setBusy(true)
    setEditing(false)
    setPageCount(1)
    viewerRef.current?.replaceChildren()
    const load = async () => {
      try {
        let record = memoryFilesRef.current.get(selectedId) || await getFile(selectedId)
        if (cancelled) return
        if (!record) throw new Error(`Stored file not found: ${selectedId}`)
        const fileUrl = await getFileUrl(record)
        if (cancelled) return
        const effectiveKind = record.type?.startsWith('image/') ? (record.type === 'image/png' ? 'PNG' : 'JPG') : record.kind
        setSelectedFile({ ...record, fileUrl, kind: effectiveKind })
        const kind = effectiveKind

        if (record.editedHtml && viewerRef.current) {
          viewerRef.current.replaceChildren()
          viewerRef.current.innerHTML = record.editedHtml
          const savedPages = viewerRef.current.querySelectorAll('.docx-wrapper > section.docx, .paper-page')
          setPageCount(savedPages.length || 1)
        } else if (kind === 'Word' && record.name.toLowerCase().endsWith('.docx')) {
          const response = await fetch(fileUrl)
          if (!response.ok) throw new Error('Unable to access DOCX')
          const buffer = await response.arrayBuffer()
          const docxViewer = await import('docx-preview')
          if (viewerRef.current) {
            viewerRef.current.replaceChildren()
            await docxViewer.renderAsync(buffer.slice(0), viewerRef.current, undefined, {
              inWrapper: true, ignoreWidth: false, ignoreHeight: false, breakPages: true,
              ignoreLastRenderedPageBreak: false
            })
            if (!cancelled) {
              const pagination = paginateDocxPages(viewerRef.current)
              pageResizeObserver = pagination.observer
              setPageCount(pagination.count)
            }
          }
        } else if (kind === 'PDF') {
          const pdfjs = await import('pdfjs-dist')
          pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker
          const pdf = await pdfjs.getDocument({ url: fileUrl }).promise
          if (cancelled || !viewerRef.current) return
          viewerRef.current.replaceChildren()
          setPageCount(pdf.numPages)
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i)
            const viewport = page.getViewport({ scale: 1.15 })
            const canvas = document.createElement('canvas')
            canvas.className = 'pdf-canvas'
            canvas.width = viewport.width
            canvas.height = viewport.height
            await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise
            const sheet = document.createElement('section')
            sheet.className = 'pdf-sheet paper-page'
            sheet.style.aspectRatio = `${viewport.width} / ${viewport.height}`
            sheet.append(canvas)
            viewerRef.current.append(sheet)
          }
        } else if (kind === 'PNG' || kind === 'JPG') {
          const sheet = document.createElement('section')
          sheet.className = 'image-page paper-page'
          const image = document.createElement('img')
          image.className = 'generated-image'
          image.src = fileUrl
          image.alt = record.name
          sheet.append(image)
          viewerRef.current?.replaceChildren(sheet)
        } else if (kind === 'Excel') {
          const response = await fetch(fileUrl)
          const buffer = await response.arrayBuffer()
          const { default: ExcelJS } = await import('exceljs')
          const workbook = new ExcelJS.Workbook()
          await workbook.xlsx.load(buffer.slice(0))
          const sheet = workbook.worksheets[0]
          const rows = []
          sheet.eachRow({ includeEmpty: true }, (row) => {
            rows.push(`<tr>${row.values.slice(1).map((val) => `<td>${escapeHtml(String(val ?? ''))}</td>`).join('')}</tr>`)
          })
          viewerRef.current.innerHTML = `<section class="spreadsheet-page paper-page"><table id="sheet-table"><tbody>${rows.join('')}</tbody></table></section>`
          setPageCount(1)
        } else {
          const response = await fetch(fileUrl)
          const text = await response.text()
          setTextContent(text)
          if (viewerRef.current) {
            viewerRef.current.innerHTML = `<section class="text-page paper-page"><article>${escapeHtml(text).replace(/\n/g, '<br>')}</article></section>`
          }
          setPageCount(1)
        }
      } catch (e) {
        if (!cancelled) {
          console.error(e)
          setMessage('Ֆայլը չհաջողվեց բացել։')
        }
      } finally {
        if (!cancelled) setBusy(false)
      }
    }
    load()
    return () => { cancelled = true; pageResizeObserver?.disconnect() }
  }, [selectedId, isMobileDevice])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer) return

    const editableElements = [
      ...viewer.querySelectorAll('.text-page article, .docx-wrapper > section.docx article, .docx-wrapper > section.docx, .spreadsheet-page')
    ]

    editableElements.forEach((element) => {
      element.setAttribute('contenteditable', editing ? 'true' : 'false')
      element.setAttribute('spellcheck', 'false')
    })

    if (editing && !spellUnderlineEditing) {
      viewer.querySelectorAll('mark.spell-error').forEach((mark) => {
        mark.replaceWith(document.createTextNode(mark.textContent || ''))
      })
    }
  }, [editing, selectedId, busy, spellUnderlineEditing])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer) return
    const handleInput = () => {
      viewer.querySelectorAll('mark.spell-error').forEach((mark) => {
        if (mark.textContent !== mark.dataset.original) {
          mark.replaceWith(document.createTextNode(mark.textContent || ''))
        }
      })
    }
    viewer.addEventListener('input', handleInput)
    return () => viewer.removeEventListener('input', handleInput)
  }, [editing, selectedId, busy])

  const handleUpload = async (event) => {
    const input = event.currentTarget
    const incoming = [...(input.files || [])]
    if (!incoming.length) return
    setBusy(true)
    try {
      for (const file of incoming) {
        const folderPath = file.webkitRelativePath?.split('/').slice(0, -1).join('/') || ''
        if (folderPath) {
          const segments = folderPath.split('/')
          for (let index = 1; index <= segments.length; index += 1) {
            await putFolder({ path: segments.slice(0, index).join('/'), addedAt: Date.now() })
          }
        }
        const fileUrl = createSafeFileUrl(file)
        const record = { id: createFileId(), name: file.name, kind: classifyFile(file), size: file.size, type: file.type, addedAt: Date.now(), blob: file, fileUrl, folderPath }
        await saveFileRecord(record)
        setSelectedId(record.id)
      }
      await refreshFiles()
      await refreshFolders()
      setFileCategory('all')
      setActiveView('documents')
    } catch (error) {
      console.error(error)
      setMessage('Ֆայլը չհաջողվեց պահպանել կամ բացել։')
    } finally {
      setBusy(false)
      input.value = ''
    }
  }

  const openPrintPreview = () => setPreviewOpen(true)
  const closeSelectedFile = () => setSelectedId(null)
  const openCreateModal = () => {
    setNewDocFormat(defaultPaper)
    setCreateModalOpen(true)
  }
  const openPagePreview = () => {
    setPreviewIndex(1)
    setPagePreviewOpen(true)
  }
  const createDocument = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
    const pageSize = PAPER_SIZES[newDocFormat] || PAPER_SIZES.A4
    const title = (newDocTitle.trim() || 'Անվերնագիր').replace(/[\\/:*?"<>|]/g, '-')
    const outputFormats = {
      docx: { extension: 'docx', kind: 'Word', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
      pdf: { extension: 'pdf', kind: 'PDF', type: 'application/pdf' },
      jpg: { extension: 'jpg', kind: 'JPG', type: 'image/jpeg' },
      png: { extension: 'png', kind: 'PNG', type: 'image/png' },
      txt: { extension: 'txt', kind: 'Փաստաթուղթ', type: 'text/plain' },
    }
    const output = outputFormats[newDocOutputFormat] || outputFormats.docx
    let blob

    if (newDocOutputFormat === 'docx') {
      const { Document, Packer, Paragraph } = await import('docx')
      const document = new Document({
        sections: [{
          properties: { page: { size: { width: Math.round((pageSize.width / 25.4) * 1440), height: Math.round((pageSize.height / 25.4) * 1440), orientation: 'portrait' } } },
          children: (newDocText || '').split(/\r?\n/).map((line) => new Paragraph({ text: line })),
        }],
      })
      blob = await Packer.toBlob(document)
    } else if (newDocOutputFormat === 'txt') {
      blob = new Blob([newDocText || ''], { type: output.type })
    } else {
      const canvas = document.createElement('canvas')
      canvas.width = Math.round((pageSize.width / 25.4) * 96)
      canvas.height = Math.round((pageSize.height / 25.4) * 96)
      const context = canvas.getContext('2d')
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.fillStyle = '#17212b'
      context.textBaseline = 'top'
      const margin = Math.round(canvas.width * 0.095)
      const titleFontSize = Math.max(20, Math.round(canvas.width * 0.025))
      const bodyFontSize = Math.max(16, Math.round(canvas.width * 0.017))
      context.font = `600 ${titleFontSize}px Arial, "Noto Sans Armenian", sans-serif`
      context.fillText(title, margin, margin)
      context.font = `${bodyFontSize}px Arial, "Noto Sans Armenian", sans-serif`
      const lineHeight = Math.round(bodyFontSize * 1.55)
      const maxWidth = canvas.width - margin * 2
      let y = margin + titleFontSize + lineHeight
      for (const paragraph of (newDocText || '').split(/\r?\n/)) {
        let line = ''
        for (const word of paragraph.split(/\s+/)) {
          const nextLine = line ? `${line} ${word}` : word
          if (context.measureText(nextLine).width > maxWidth && line) {
            if (y + lineHeight > canvas.height - margin) break
            context.fillText(line, margin, y)
            y += lineHeight
            line = word
          } else line = nextLine
        }
        if (y + lineHeight > canvas.height - margin) break
        context.fillText(line, margin, y)
        y += lineHeight
        if (y + lineHeight > canvas.height - margin) break
      }

      if (newDocOutputFormat === 'pdf') {
        const { PDFDocument } = await import('pdf-lib')
        const pdf = await PDFDocument.create()
        const pngBytes = await (await fetch(canvas.toDataURL('image/png'))).arrayBuffer()
        const image = await pdf.embedPng(pngBytes)
        const page = pdf.addPage([pageSize.width / 25.4 * 72, pageSize.height / 25.4 * 72])
        page.drawImage(image, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() })
        blob = new Blob([await pdf.save()], { type: output.type })
      } else {
        blob = await new Promise((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Պատկերը չհաջողվեց ստեղծել։')), output.type, 0.92))
      }
    }

    const record = {
      id: createFileId(), name: `${title}.${output.extension}`, kind: output.kind, size: blob.size,
      type: output.type, addedAt: Date.now(), blob, paperSize: newDocFormat, orientation: 'portrait', folderPath: '',
    }
    await saveFileRecord(record)
    await refreshFiles()
    setFileCategory('all')
    setSelectedId(record.id)
    setActiveView('documents')
    setCreateModalOpen(false)
    setNewDocTitle('')
    setNewDocText('')
    setNewDocOutputFormat('docx')
    } catch (error) {
      console.error(error)
      setMessage('Փաստաթուղթը չհաջողվեց ստեղծել։')
    } finally {
      setBusy(false)
    }
  }
  const createPin = async () => {
    try {
      const salt = randomSalt()
      const config = { salt, hash: await hashPin(pinSetup, salt) }
      await setConfig('pin', config)
      setPinHash(config)
      setPinSetup('')
      setSecurityMessage('')
      return true
    } catch (error) {
      console.warn(error)
      setSecurityMessage('PIN-ը չհաջողվեց պահպանել։')
      return false
    }
  }
  const unlock = async () => {
    try {
      if (pinHash && await hashPin(pinInput, pinHash.salt) === pinHash.hash) {
        setLocked(false)
        setPinInput('')
        setSecurityMessage('')
      } else {
        setSecurityMessage('PIN-ը սխալ է։')
      }
    } catch (error) {
      console.warn(error)
      setSecurityMessage('Չհաջողվեց ստուգել PIN-ը։')
    }
  }
  const removePin = async () => {
    try {
      if (!pinHash || await hashPin(pinInput, pinHash.salt) !== pinHash.hash) {
        setSecurityMessage('PIN-ը սխալ է։')
        return false
      }
      await removeConfig('pin')
      setPinHash('')
      setPinInput('')
      setLocked(false)
      setSecurityMessage('')
      return true
    } catch (error) {
      console.warn(error)
      setSecurityMessage('PIN-ը չհաջողվեց հեռացնել։')
      return false
    }
  }
  const runSpellCheck = async ({ trigger = 'button' } = {}) => {
    const isSaveCheck = trigger === 'save'
    if (!selectedId || (!isSaveCheck && (editing || spellReportOpen))) return
    setSpellChecking(true)
    if (!isSaveCheck) setSpellReportOpen(true)
    const results = []
    const seen = new Set()

    try {
      const viewer = viewerRef.current
      viewer?.querySelectorAll('mark.spell-error').forEach((mark) => mark.replaceWith(...mark.childNodes))
      viewer?.normalize()

      if (selectedFile?.kind === 'PDF') {
        const pdfjs = await import('pdfjs-dist')
        pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker
        const pdf = await pdfjs.getDocument({ url: selectedFile.fileUrl }).promise
        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
          const page = await pdf.getPage(pageNumber)
          const content = await page.getTextContent()
          const items = content.items.filter((item) => item.str).sort((a, b) => (b.transform?.[5] || 0) - (a.transform?.[5] || 0))
          const lines = []
          for (const item of items) {
            const y = item.transform?.[5] || 0
            let line = lines.find((entry) => Math.abs(entry.y - y) < 5)
            if (!line) {
              line = { y, text: '' }
              lines.push(line)
            }
            line.text += `${line.text ? ' ' : ''}${item.str}`
          }
          lines.forEach((line, lineIndex) => {
            for (const match of line.text.matchAll(/[\p{L}\p{M}][\p{L}\p{M}'’-]*/gu)) {
              const word = match[0]
              const suggestion = findSpellingSuggestion(word, language)
              if (suggestion) {
                const key = `${pageNumber}-${lineIndex + 1}-${word}-${suggestion}`
                if (!seen.has(key)) {
                  seen.add(key)
                  results.push({ word, suggestion, page: pageNumber, line: lineIndex + 1 })
                }
              }
            }
          })
        }
      } else {
        let pages = []
        if (selectedFile?.kind === 'Word') pages = [...(viewerRef.current?.querySelectorAll('.docx-wrapper > section.docx') || [])]
        if (!pages.length) pages = [...(viewerRef.current?.querySelectorAll('.text-page, .spreadsheet-page, .paper-page') || [])]
        if (!pages.length && viewerRef.current?.firstElementChild) pages = [viewerRef.current.firstElementChild]

        pages.forEach((page, pageIndex) => {
          const blockElements = [...page.querySelectorAll('p, li, td, th, h1, h2, h3, h4, h5, h6, div')]
            .filter((element) => ![...element.children].some((child) => /^(P|LI|TD|TH|H[1-6]|DIV)$/.test(child.tagName)))
          const lines = blockElements.length ? blockElements.map((element) => element.innerText || element.textContent || '') : String(page.innerText || page.textContent || '').split(/\n+/).filter(Boolean)

          lines.forEach((line, lineIndex) => {
            for (const match of String(line).matchAll(/[\p{L}\p{M}][\p{L}\p{M}'’-]*/gu)) {
              const word = match[0]
              const suggestion = findSpellingSuggestion(word, language)
              if (!suggestion) continue
              const key = `${pageIndex + 1}-${lineIndex + 1}-${word}-${suggestion}`
              if (!seen.has(key)) {
                seen.add(key)
                results.push({ word, suggestion, page: pageIndex + 1, line: lineIndex + 1 })
              }
            }
          })

          if (!spellRedUnderline) return
          const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
              return node.parentElement?.closest('script, style, mark.spell-error')
                ? NodeFilter.FILTER_REJECT
                : NodeFilter.FILTER_ACCEPT
            },
          })
          const textNodes = []
          while (walker.nextNode()) textNodes.push(walker.currentNode)
          textNodes.forEach((textNode) => {
            const text = textNode.textContent || ''
            const fragment = document.createDocumentFragment()
            let cursor = 0
            let changed = false
            for (const match of text.matchAll(/[\p{L}\p{M}][\p{L}\p{M}'’-]*/gu)) {
              const suggestion = findSpellingSuggestion(match[0], language)
              if (!suggestion) continue
              fragment.append(document.createTextNode(text.slice(cursor, match.index)))
              const mark = document.createElement('mark')
              mark.className = 'spell-error'
              mark.title = suggestion
              mark.dataset.original = match[0]
              mark.dataset.page = String(pageIndex + 1)
              const blockIndex = blockElements.findIndex((block) => block.contains(textNode))
              if (blockIndex >= 0) mark.dataset.line = String(blockIndex + 1)
              mark.dataset.word = match[0]
              mark.textContent = match[0]
              fragment.append(mark)
              cursor = match.index + match[0].length
              changed = true
            }
            if (changed) {
              fragment.append(document.createTextNode(text.slice(cursor)))
              textNode.replaceWith(fragment)
            }
          })
        })
      }
    } catch (error) {
      console.warn(error)
      setMessage('Չհաջողվեց կատարել ուղղագրական ստուգումը։')
    } finally {
      setSpellResults(results)
      setSpellChecking(false)
    }
  }

  const saveDocument = async () => {
    if (!selectedId || !viewerRef.current) return
    const canEdit = selectedFile?.kind === 'Excel'
      || selectedFile?.kind === 'Փաստաթուղթ'
      || (selectedFile?.kind === 'Word' && selectedFile.name.toLowerCase().endsWith('.docx'))
    if (!canEdit) return
    setBusy(true)
    setEditing(false)
    const viewer = viewerRef.current
    try {
      viewer.querySelectorAll('[contenteditable]').forEach((element) => element.setAttribute('contenteditable', 'false'))
      viewer.querySelectorAll('mark.spell-error').forEach((mark) => mark.replaceWith(...mark.childNodes))
      viewer.normalize()
      const currentRecord = memoryFilesRef.current.get(selectedId) || await getFile(selectedId)
      if (!currentRecord) throw new Error(`File not found: ${selectedId}`)
      const updatedRecord = { ...currentRecord, editedHtml: viewer.innerHTML }
      delete updatedRecord.fileUrl
      await putFile(updatedRecord)
      memoryFilesRef.current.set(selectedId, updatedRecord)
      setFiles((currentFiles) => currentFiles.map((file) => (
        file.id === selectedId ? { ...file, editedHtml: updatedRecord.editedHtml } : file
      )))
      setSelectedFile((currentFile) => (
        currentFile?.id === selectedId ? { ...currentFile, editedHtml: updatedRecord.editedHtml } : currentFile
      ))
      await runSpellCheck({ trigger: 'save' })
    } catch (error) {
      viewer.querySelectorAll('.text-page article, .docx-wrapper > section.docx article, .docx-wrapper > section.docx, .spreadsheet-page')
        .forEach((element) => element.setAttribute('contenteditable', 'true'))
      setEditing(true)
      console.error(error)
      setMessage('Փոփոխությունները չհաջողվեց պահպանել։')
    } finally {
      setBusy(false)
    }
  }

  const navigateToSpellResult = (result) => {
    const viewer = viewerRef.current
    if (!viewer) return
    let pages = []
    if (selectedFile?.kind === 'Word') pages = [...viewer.querySelectorAll('.docx-wrapper > section.docx')]
    if (!pages.length) pages = [...viewer.querySelectorAll('.pdf-sheet, .text-page, .spreadsheet-page, .paper-page')]
    if (!pages.length && viewer.firstElementChild) pages = [viewer.firstElementChild]
    const page = pages[result.page - 1]
    if (!page) return
    const matchingMark = [...page.querySelectorAll('mark.spell-error')].find((mark) => (
      mark.dataset.word === result.word && mark.dataset.line === String(result.line)
    ))
    if (matchingMark) {
      matchingMark.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    const blockElements = [...page.querySelectorAll('p, li, td, th, h1, h2, h3, h4, h5, h6, div')]
      .filter((element) => ![...element.children].some((child) => /^(P|LI|TD|TH|H[1-6]|DIV)$/.test(child.tagName)))
    const targetLine = blockElements[result.line - 1] || page
    targetLine.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const replaceAllMatches = () => { }
  const moveFindResult = () => { }
  const navigateToPage = () => { }
  const printDocument = () => { }
  const changePreviewPage = () => { }
  const openFindPanel = () => { }
  const toggleEditing = () => setEditing((isEditing) => !isEditing)
  const removeFile = async (id) => {
    try {
      const removedFile = files.find((file) => file.id === id) || memoryFilesRef.current.get(id)
      await deleteFile(id)
      memoryFilesRef.current.delete(id)
      const fileUrl = objectUrlsRef.current.get(id)
      if (fileUrl) revokeFileUrl(fileUrl)
      objectUrlsRef.current.delete(id)
      const remainingFiles = files.filter((file) => file.id !== id)
      setFiles(remainingFiles)
      if (removedFile?.folderPath) {
        const emptyFolders = folders.filter((folder) => (
          (removedFile.folderPath === folder.path || removedFile.folderPath.startsWith(`${folder.path}/`)) &&
          !remainingFiles.some((file) => file.folderPath === folder.path || file.folderPath?.startsWith(`${folder.path}/`))
        ))
        await Promise.all(emptyFolders.map((folder) => deleteFolder(folder.path)))
        if (emptyFolders.length) await refreshFolders()
      }
      if (selectedId === id) closeSelectedFile()
      return true
    } catch (error) {
      console.warn(error)
      setMessage('Ֆայլը չհաջողվեց ջնջել։')
      return false
    }
  }
  const saveRename = () => { }

  useEffect(() => {
    localStorage.setItem('offline-studio-language', language)
    localStorage.setItem('offline-studio-theme', theme)
    localStorage.setItem('offline-studio-default-paper', defaultPaper)
    localStorage.setItem('offline-studio-preview-layout', previewLayout)
    localStorage.setItem('offline-studio-preview-zoom', String(previewZoom))
    localStorage.setItem('offline-studio-spell-underline', String(spellRedUnderline))
    localStorage.setItem('offline-studio-spell-editing', String(spellUnderlineEditing))
    document.documentElement.lang = language
    document.documentElement.dataset.theme = theme
  }, [language, theme, defaultPaper, previewLayout, previewZoom, spellRedUnderline, spellUnderlineEditing])

  const uiText = UI_TEXT[language] || UI_TEXT.hy
  const canEditSelectedFile = selectedFile?.kind === 'Excel'
    || selectedFile?.kind === 'Փաստաթուղթ'
    || (selectedFile?.kind === 'Word' && selectedFile.name.toLowerCase().endsWith('.docx'))

  if (!securityReady) return <main className="pin-lock-screen"><p>Բեռնվում է տեղային անվտանգությունը…</p></main>
  if (locked) return <PinLockScreen pinInput={pinInput} setPinInput={setPinInput} onUnlock={unlock} securityMessage={securityMessage} />

  if (isMobileDevice) {
    return (
      <MobileStudio
        files={files} selectedId={selectedId} setSelectedId={setSelectedId}
        activeView={activeView} setActiveView={setActiveView} search={search} setSearch={setSearch}
        menuOpen={menuOpen} setMenuOpen={setMenuOpen}
        busy={busy} message={message} setMessage={setMessage} pageCount={pageCount}
        editing={editing} toggleEditing={toggleEditing} saveDocument={saveDocument} canEdit={canEditSelectedFile} viewerRef={viewerRef}
        openPrintPreview={openPrintPreview} closeSelectedFile={closeSelectedFile}
        fileInputRef={fileInputRef} handleUpload={handleUpload} directoryInputRef={directoryInputRef} folders={folders}
        fileDrawerOpen={fileDrawerOpen} setFileDrawerOpen={setFileDrawerOpen}
        formatBytes={formatBytes} removeFile={removeFile} FILE_CATEGORIES={FILE_CATEGORIES}
        openCategories={openCategories} setOpenCategories={setOpenCategories} resourceMemory={resourceMemory}
        createModalOpen={createModalOpen} setCreateModalOpen={setCreateModalOpen}
        createDocument={createDocument} newDocTitle={newDocTitle} setNewDocTitle={setNewDocTitle}
        newDocText={newDocText} setNewDocText={setNewDocText}
        newDocFormat={newDocFormat} setNewDocFormat={setNewDocFormat}
        newDocOutputFormat={newDocOutputFormat} setNewDocOutputFormat={setNewDocOutputFormat}
        PAPER_SIZES={PAPER_SIZES} fileCategory={fileCategory} setFileCategory={setFileCategory}
        pinHash={pinHash} createPin={createPin} removePin={removePin} pinInput={pinInput} setPinInput={setPinInput}
        pinSetup={pinSetup} setPinSetup={setPinSetup} securityMessage={securityMessage} lockApp={() => setLocked(true)}
        language={language} setLanguage={setLanguage} uiText={uiText}
        runSpellCheck={runSpellCheck} spellChecking={spellChecking} spellResults={spellResults} onSpellResultClick={navigateToSpellResult}
        spellReportOpen={spellReportOpen} setSpellReportOpen={setSpellReportOpen}
        settingsOpen={settingsOpen} setSettingsOpen={setSettingsOpen}
        pagePreviewOpen={pagePreviewOpen} setPagePreviewOpen={setPagePreviewOpen} previewRef={previewRef}
        previewIndex={previewIndex} setPreviewIndex={setPreviewIndex}
        theme={theme} setTheme={setTheme} defaultPaper={defaultPaper} setDefaultPaper={setDefaultPaper}
        previewLayout={previewLayout} setPreviewLayout={setPreviewLayout} previewZoom={previewZoom} setPreviewZoom={setPreviewZoom}
        spellRedUnderline={spellRedUnderline} setSpellRedUnderline={setSpellRedUnderline}
        spellUnderlineEditing={spellUnderlineEditing} setSpellUnderlineEditing={setSpellUnderlineEditing}
        openCreateModal={openCreateModal} openPagePreview={openPagePreview}
      />
    )
  }

  return (
    <DesktopStudio
      files={files} selectedId={selectedId} setSelectedId={setSelectedId}
      activeView={activeView} setActiveView={setActiveView} search={search} setSearch={setSearch}
      busy={busy} message={message} setMessage={setMessage} pageCount={pageCount}
      editing={editing} toggleEditing={toggleEditing} saveDocument={saveDocument} canEdit={canEditSelectedFile}
      openPrintPreview={openPrintPreview} closeSelectedFile={closeSelectedFile}
      fileInputRef={fileInputRef} handleUpload={handleUpload} viewerRef={viewerRef} directoryInputRef={directoryInputRef} folders={folders}
      fileDrawerOpen={fileDrawerOpen} setFileDrawerOpen={setFileDrawerOpen} menuOpen={menuOpen} setMenuOpen={setMenuOpen}
      formatBytes={formatBytes} removeFile={removeFile} FILE_CATEGORIES={FILE_CATEGORIES}
      openCategories={openCategories} setOpenCategories={setOpenCategories} resourceMemory={resourceMemory}
      createModalOpen={createModalOpen} setCreateModalOpen={setCreateModalOpen}
      pinHash={pinHash} createPin={createPin} removePin={removePin} pinInput={pinInput} setPinInput={setPinInput}
      pinSetup={pinSetup} setPinSetup={setPinSetup} securityMessage={securityMessage} lockApp={() => setLocked(true)}
      createDocument={createDocument} newDocTitle={newDocTitle} setNewDocTitle={setNewDocTitle}
      newDocText={newDocText} setNewDocText={setNewDocText} newDocFormat={newDocFormat} setNewDocFormat={setNewDocFormat}
      newDocOutputFormat={newDocOutputFormat} setNewDocOutputFormat={setNewDocOutputFormat} PAPER_SIZES={PAPER_SIZES}
      fileCategory={fileCategory} setFileCategory={setFileCategory}
      renameValue={renameValue} setRenameValue={setRenameValue} saveRename={saveRename}
      openFileMenuId={openFileMenuId} setOpenFileMenuId={setOpenFileMenuId} fileMenuRef={fileMenuRef}
      language={language} setLanguage={setLanguage} uiText={uiText}
      runSpellCheck={runSpellCheck} spellChecking={spellChecking} spellResults={spellResults} onSpellResultClick={navigateToSpellResult}
      spellReportOpen={spellReportOpen} setSpellReportOpen={setSpellReportOpen}
      settingsOpen={settingsOpen} setSettingsOpen={setSettingsOpen}
      pagePreviewOpen={pagePreviewOpen} setPagePreviewOpen={setPagePreviewOpen} previewRef={previewRef}
      previewIndex={previewIndex} setPreviewIndex={setPreviewIndex}
      openCreateModal={openCreateModal} openPagePreview={openPagePreview}
      theme={theme} setTheme={setTheme} defaultPaper={defaultPaper} setDefaultPaper={setDefaultPaper}
      previewLayout={previewLayout} setPreviewLayout={setPreviewLayout} previewZoom={previewZoom} setPreviewZoom={setPreviewZoom}
      spellRedUnderline={spellRedUnderline} setSpellRedUnderline={setSpellRedUnderline}
      spellUnderlineEditing={spellUnderlineEditing} setSpellUnderlineEditing={setSpellUnderlineEditing}
    />
  )
}