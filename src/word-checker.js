import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

const WORD_PATTERN = /[\p{L}\p{M}][\p{L}\p{M}'’-]*/gu

function normalizedWord(word) {
  return word.toLocaleLowerCase()
}

function levenshteinDistance(left, right, limit) {
  if (Math.abs(left.length - right.length) > limit) return limit + 1
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index)

  for (let row = 1; row <= left.length; row += 1) {
    const current = [row]
    for (let column = 1; column <= right.length; column += 1) {
      current[column] = Math.min(
        current[column - 1] + 1,
        previous[column] + 1,
        previous[column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1)
      )
    }
    previous = current
  }
  return previous[right.length]
}

function suggestWord(word, dictionary) {
  if (word.length < 3 || !dictionary.length) return ''
  const limit = word.length > 7 ? 2 : 1
  let bestWord = ''
  let bestDistance = limit + 1
  for (const candidate of dictionary) {
    const normalizedCandidate = normalizedWord(candidate)
    if (Math.abs(normalizedCandidate.length - word.length) > limit) continue
    const distance = levenshteinDistance(word, normalizedCandidate, limit)
    if (distance < bestDistance) {
      bestWord = candidate
      bestDistance = distance
    }
  }
  return bestDistance <= limit ? bestWord : ''
}

function scanLine(text, page, line, knownWords, dictionaryWords, suggestions) {
  const matches = text.matchAll(WORD_PATTERN)
  const errors = []
  for (const match of matches) {
    const word = match[0]
    const normalized = normalizedWord(word)
    if (knownWords.has(normalized)) continue
    if (!suggestions.has(normalized)) suggestions.set(normalized, suggestWord(normalized, dictionaryWords))
    errors.push({
      word,
      page,
      line,
      suggestion: suggestions.get(normalized),
    })
  }
  return errors
}

function reportForLines(pages, dictionary) {
  const knownWords = new Set(dictionary.map(normalizedWord))
  const dictionaryWords = [...knownWords]
  const suggestions = new Map()
  return pages.flatMap((lines, pageIndex) => lines.flatMap((text, lineIndex) => (
    scanLine(text, pageIndex + 1, lineIndex + 1, knownWords, dictionaryWords, suggestions)
  )))
}

function getRenderedPages(viewer) {
  const docxPages = [...viewer.querySelectorAll('.docx-wrapper > section.docx')]
  if (docxPages.length) return docxPages
  return [...viewer.querySelectorAll('.text-page, .spreadsheet-page')]
}

function clearHighlights(viewer) {
  viewer.querySelectorAll('.spell-error-mark').forEach((mark) => mark.replaceWith(...mark.childNodes))
  viewer.querySelectorAll('.spell-error-overlay').forEach((overlay) => overlay.remove())
  viewer.normalize()
}

function highlightTextPages(viewer, errors) {
  const pages = getRenderedPages(viewer)
  const unknownWords = new Set(errors.map((error) => normalizedWord(error.word)))

  pages.forEach((page, pageIndex) => {
    const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return node.parentElement?.closest('script, style, .spell-error-overlay') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
      },
    })
    const textNodes = []
    while (walker.nextNode()) textNodes.push(walker.currentNode)

    textNodes.forEach((node) => {
      const text = node.nodeValue || ''
      WORD_PATTERN.lastIndex = 0
      let match
      let cursor = 0
      let changed = false
      const fragment = document.createDocumentFragment()
      while ((match = WORD_PATTERN.exec(text))) {
        if (!unknownWords.has(normalizedWord(match[0]))) continue
        if (match.index > cursor) fragment.append(document.createTextNode(text.slice(cursor, match.index)))
        const mark = document.createElement('mark')
        mark.className = 'spell-error-mark'
        mark.dataset.page = String(pageIndex + 1)
        mark.dataset.word = normalizedWord(match[0])
        mark.textContent = match[0]
        fragment.append(mark)
        cursor = match.index + match[0].length
        changed = true
      }
      if (changed) {
        if (cursor < text.length) fragment.append(document.createTextNode(text.slice(cursor)))
        node.replaceWith(fragment)
      }
    })
  })
}

function pdfLinesForPage(items, viewport) {
  const positionedItems = items
    .filter((item) => item.str?.trim())
    .map((item) => {
      const [x, y] = viewport.convertToViewportPoint(item.transform[4], item.transform[5])
      return { item, x, y }
    })
    .sort((left, right) => left.y - right.y || left.x - right.x)

  const lines = []
  positionedItems.forEach((positioned) => {
    let line = lines.find((candidate) => Math.abs(candidate.y - positioned.y) <= 3)
    if (!line) {
      line = { y: positioned.y, items: [] }
      lines.push(line)
    }
    line.items.push(positioned)
  })
  lines.sort((left, right) => left.y - right.y)
  lines.forEach((line) => line.items.sort((left, right) => left.x - right.x))
  return lines
}

function highlightPdfLines(viewer, pageData, errors) {
  const errorsByLine = new Map()
  errors.forEach((error) => {
    const key = `${error.page}:${error.line}`
    if (!errorsByLine.has(key)) errorsByLine.set(key, new Set())
    errorsByLine.get(key).add(normalizedWord(error.word))
  })

  pageData.forEach(({ pageNumber, viewport, lines }) => {
    const sheet = viewer.querySelectorAll('.pdf-sheet')[pageNumber - 1]
    if (!sheet) return
    sheet.style.position = 'relative'
    const overlay = document.createElement('div')
    overlay.className = 'spell-error-overlay'
    overlay.setAttribute('aria-hidden', 'true')

    lines.forEach((line, lineIndex) => {
      const lineWords = errorsByLine.get(`${pageNumber}:${lineIndex + 1}`)
      if (!lineWords) return
      line.items.forEach(({ item, x, y }) => {
        const matchingWord = [...item.str.matchAll(WORD_PATTERN)]
          .map((match) => normalizedWord(match[0]))
          .find((word) => lineWords.has(word))
        if (!matchingWord) return
        const marker = document.createElement('span')
        marker.className = 'spell-error-mark spell-error-pdf-mark'
        marker.dataset.page = String(pageNumber)
        marker.dataset.line = String(lineIndex + 1)
        marker.dataset.word = matchingWord
        marker.style.left = `${x}px`
        marker.style.top = `${Math.max(0, y - (item.height || 10) * viewport.scale)}px`
        marker.style.width = `${Math.max(item.width * viewport.scale, 8)}px`
        marker.style.height = `${Math.max((item.height || 10) * viewport.scale, 8)}px`
        overlay.append(marker)
      })
    })
    sheet.append(overlay)
  })
}

async function scanPdf(record, dictionary, viewer) {
  const blob = record.blob instanceof Blob
    ? record.blob
    : record.file instanceof Blob
      ? record.file
      : null
  if (!blob) throw new Error('PDF ֆայլի բովանդակությունը հասանելի չէ։')

  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker
  const pdf = await pdfjs.getDocument({ data: await blob.arrayBuffer() }).promise
  const pageData = []
  const pages = []
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber)
    const viewport = page.getViewport({ scale: 1.15 })
    const content = await page.getTextContent()
    const lines = pdfLinesForPage(content.items, viewport)
    pageData.push({ pageNumber, viewport, lines })
    pages.push(lines.map((line) => line.items.map(({ item }) => item.str).join(' ')))
  }
  if (!pages.some((lines) => lines.some((line) => line.trim()))) {
    throw new Error('PDF-ում ընթերցվող տեքստ չի գտնվել։ Սկանավորված պատկերային PDF-ի OCR-ը դեռ հասանելի չէ։')
  }
  const errors = reportForLines(pages, dictionary)
  clearHighlights(viewer)
  highlightPdfLines(viewer, pageData, errors)
  return errors
}

export async function scanDocument(record, dictionary, viewer) {
  if (!record || !viewer) throw new Error('Բացեք փաստաթուղթը՝ նախքան ստուգումը։')
  if (!dictionary.length) throw new Error('Ստուգման համար նախ ավելացրեք բառացանկի բառերը։')
  if (record.kind === 'PDF' || record.name.toLowerCase().endsWith('.pdf')) {
    return scanPdf(record, dictionary, viewer)
  }

  const pages = getRenderedPages(viewer)
  if (!pages.length) throw new Error('Փաստաթղթի տեքստը հասանելի չէ ստուգման համար։')
  const linesByPage = pages.map((page) => {
    if (page.classList.contains('spreadsheet-page')) {
      const rows = [...page.querySelectorAll('tr')]
      if (rows.length) return rows.map((row) => row.innerText || '')
    }
    const text = page.querySelector('article')?.innerText || page.innerText || ''
    return text.split(/\r?\n/)
  })
  const errors = reportForLines(linesByPage, dictionary)
  clearHighlights(viewer)
  highlightTextPages(viewer, errors)
  return errors
}
