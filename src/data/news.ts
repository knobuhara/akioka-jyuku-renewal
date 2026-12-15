import { ref } from 'vue'

type NewsContent =
  | { type: 'body'; text: string }
  | { type: 'image'; src: string; alt: string }
  | { type: 'link' | 'pdf'; href: string; text: string }

interface NewsItem {
  id: string
  date: string
  title: string
  category: string
  isNew: boolean
  content: NewsContent[]
}

function parseNews(path: string, xml: string, newsRoot: URL): NewsItem {
  function fail(message: string): never {
    throw new Error(`ニュース ${path}: ${message}`)
  }

  const match = path.match(/^(\d{4})\/(\d{2})\/(\d{2})(?:-([1-9]\d*))?\.xml$/)
  if (!match) return fail('ファイル名は yyyy/mm/dd.xml または yyyy/mm/dd-連番.xml にしてください')
  if (match[4] && Number(match[4]) < 2) return fail('連番は2以上を指定してください')
  const [, year, month, day] = match
  const isoDate = `${year}-${month}-${day}`
  const parsedDate = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== isoDate) {
    return fail('ファイル名の日付が正しくありません')
  }

  const document = new DOMParser().parseFromString(xml, 'application/xml')
  if (document.querySelector('parsererror') || document.documentElement.tagName !== 'news') {
    return fail('XMLが不正か、ルート要素が <news> ではありません')
  }

  const elements = Array.from(document.documentElement.children)
  const allowed = new Set(['title', 'displayDate', 'category', 'isNew', 'body', 'image', 'link', 'pdf'])
  for (const element of elements) {
    if (!allowed.has(element.tagName)) fail(`未対応の要素 <${element.tagName}> があります`)
  }

  function field(name: string, required = false): string {
    const matches = elements.filter((element) => element.tagName === name)
    if (matches.length > 1) return fail(`<${name}> は1つだけ指定してください`)
    const value = matches[0]?.textContent?.trim() ?? ''
    if (required && !value) return fail(`<${name}> は必須です`)
    return value
  }

  function resolveUrl(value: string, allowContact = false): string {
    if (!value) return fail('リンク先またはファイルのパスが空です')
    if (/^[a-z][a-z\d+.-]*:/i.test(value)) {
      const url = new URL(value)
      if (url.protocol === 'https:' || url.protocol === 'http:' ||
          (allowContact && (url.protocol === 'mailto:' || url.protocol === 'tel:'))) return value
      return fail(`使用できないURLです: ${value}`)
    }

    const base = new URL(path, newsRoot)
    const resolved = new URL(value, base)
    if (resolved.origin !== newsRoot.origin || !resolved.pathname.startsWith(newsRoot.pathname)) {
      return fail(`ニュースフォルダ内のファイルを指定してください: ${value}`)
    }
    return resolved.href
  }

  const isNew = field('isNew') || 'false'
  if (isNew !== 'true' && isNew !== 'false') fail('<isNew> は true または false にしてください')

  const content: NewsContent[] = []
  for (const element of elements) {
    if (element.tagName === 'body') {
      const text = element.textContent?.trim() ?? ''
      if (!text) fail('<body> が空です')
      content.push({ type: 'body', text })
    } else if (element.tagName === 'image') {
      const alt = element.getAttribute('alt')
      if (alt === null) fail('<image> に alt 属性を指定してください')
      content.push({ type: 'image', src: resolveUrl(element.getAttribute('src') ?? ''), alt: alt ?? '' })
    } else if (element.tagName === 'link' || element.tagName === 'pdf') {
      const text = element.textContent?.trim() ?? ''
      if (!text) fail(`<${element.tagName}> の表示名が空です`)
      const type = element.tagName
      content.push({ type, href: resolveUrl(element.getAttribute('href') ?? '', type === 'link'), text })
    }
  }

  return {
    id: path,
    date: field('displayDate') || `${year}年${month}月${day}日`,
    title: field('title', true),
    category: field('category'),
    isNew: isNew === 'true',
    content
  }
}

export const newsItems = ref<NewsItem[]>([])
export const newsLoading = ref(false)
export const newsError = ref('')
let pendingLoad: Promise<void> | undefined

export function loadNews(): Promise<void> {
  if (pendingLoad) return pendingLoad
  newsLoading.value = true
  newsError.value = ''

  pendingLoad = (async () => {
    try {
      const newsRoot = new URL(`${import.meta.env.BASE_URL}news-data/`, window.location.origin)
      const response = await fetch(new URL('index.json', newsRoot), { cache: 'no-store' })
      if (!response.ok) throw new Error(`記事一覧を取得できませんでした (${response.status})`)
      const paths: unknown = await response.json()
      if (!Array.isArray(paths) || !paths.every((path) => typeof path === 'string' && /^\d{4}\/\d{2}\/\d{2}(?:-[1-9]\d*)?\.xml$/.test(path))) {
        throw new Error('記事一覧には yyyy/mm/dd.xml 形式のパスを配列で指定してください')
      }
      if (new Set(paths).size !== paths.length) throw new Error('記事一覧に重複があります')

      const articles = await Promise.all(paths.map(async (path: string) => {
        const articleResponse = await fetch(new URL(path, newsRoot), { cache: 'no-store' })
        if (!articleResponse.ok) throw new Error(`ニュース ${path} を取得できませんでした (${articleResponse.status})`)
        return parseNews(path, await articleResponse.text(), newsRoot)
      }))
      const normalize = (path: string) => path.replace(/(\/\d{2})\.xml$/, '$1-1.xml')
      newsItems.value = articles.sort((a, b) => normalize(b.id).localeCompare(normalize(a.id), undefined, { numeric: true }))
    } catch (error) {
      console.error('ニュースの読み込みに失敗しました:', error)
      newsItems.value = []
      newsError.value = 'ニュースを読み込めませんでした。時間をおいて再度お試しください。'
    } finally {
      newsLoading.value = false
      pendingLoad = undefined
    }
  })()

  return pendingLoad
}

