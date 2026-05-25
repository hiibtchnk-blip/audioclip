# AudioClip PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** iOS版AudioClipをNext.js 15 PWAに移植し、URL記事取得・音声読み上げ・IndexedDB保存をVercelで動作させる。

**Architecture:** Next.js App Router（Client Components中心）+ IndexedDB（idb）でローカルデータ保存。Vercel API RouteをCORSプロキシとして使用しURLから記事本文を取得。Web Speech APIで音声読み上げを実装。

**Tech Stack:** Next.js 15, TypeScript, Tailwind CSS, idb, cheerio, @ducanh2912/next-pwa, Jest, @testing-library/react, fake-indexeddb

---

## ファイルマップ

| ファイル | 役割 |
|---|---|
| `lib/types.ts` | Article型定義 |
| `lib/db.ts` | IndexedDB CRUD操作（idb） |
| `lib/speech.ts` | Web Speech API ラッパー |
| `app/layout.tsx` | PWA設定・共通レイアウト |
| `app/globals.css` | Tailwindベーススタイル |
| `app/page.tsx` | 記事一覧画面（Client Component） |
| `app/articles/[id]/page.tsx` | 記事再生画面（Client Component） |
| `app/api/fetch-article/route.ts` | CORSプロキシ API Route |
| `components/ArticleCard.tsx` | 記事カード（一覧用） |
| `components/CategoryChip.tsx` | カテゴリ選択チップ |
| `components/AddArticleSheet.tsx` | 記事追加モーダル |
| `components/PlayerBar.tsx` | 再生コントロールバー |
| `public/manifest.json` | PWA設定 |
| `next.config.ts` | @ducanh2912/next-pwa設定 |
| `jest.config.ts` | Jest設定 |
| `jest.setup.ts` | @testing-library/jest-dom初期化 |

---

## Task 1: プロジェクトスキャフォールド

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `jest.config.ts`, `jest.setup.ts`, `.gitignore`

- [ ] **Step 1: Next.jsプロジェクトを初期化する**

```bash
cd /c/claude/audioclip
npx create-next-app@latest . --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*" --yes
```

Expected: `package.json`, `app/`, `public/`, `tailwind.config.ts` などが生成される

- [ ] **Step 2: 追加依存パッケージをインストールする**

```bash
npm install idb cheerio @ducanh2912/next-pwa
npm install --save-dev jest jest-environment-jsdom @testing-library/react @testing-library/jest-dom @types/jest fake-indexeddb ts-node
```

- [ ] **Step 3: Jest設定ファイルを作成する**

`jest.config.ts` を作成:

```typescript
import type { Config } from 'jest'
import nextJest from 'next/jest.js'

const createJestConfig = nextJest({ dir: './' })

const config: Config = {
  testEnvironment: 'jsdom',
  setupFilesAfterFramework: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
}

export default createJestConfig(config)
```

- [ ] **Step 4: Jest setupファイルを作成する**

`jest.setup.ts` を作成:

```typescript
import '@testing-library/jest-dom'
```

- [ ] **Step 5: .gitignoreに追記する**

`.gitignore` に以下を追記（既存ファイルに追記）:

```
.superpowers/
/public/sw.js
/public/workbox-*.js
```

- [ ] **Step 6: package.jsonにtestスクリプトを確認・追記する**

`package.json` の `scripts` に以下が含まれているか確認し、なければ追記:

```json
"test": "jest",
"test:watch": "jest --watch"
```

- [ ] **Step 7: コミットする**

```bash
git add -A
git commit -m "chore: Next.js 15 PWA プロジェクト初期化"
```

---

## Task 2: 型定義

**Files:**
- Create: `lib/types.ts`
- Test: `lib/__tests__/types.test.ts`

- [ ] **Step 1: テストファイルを作成する**

`lib/__tests__/types.test.ts` を作成:

```typescript
import type { Article } from '../types'

describe('Article type', () => {
  it('adult categoryを持つArticleが型として有効である', () => {
    const article: Article = {
      id: '123',
      title: 'テスト記事',
      content: '本文テキスト',
      url: 'https://example.com',
      category: 'adult',
      createdAt: Date.now(),
      playbackProgress: 0,
      readingSpeed: 1.0,
    }
    expect(article.category).toBe('adult')
    expect(article.playbackProgress).toBe(0)
  })

  it('kids categoryを持ちurlなしのArticleが型として有効である', () => {
    const article: Article = {
      id: '456',
      title: '子供の記事',
      content: '本文テキスト',
      category: 'kids',
      createdAt: Date.now(),
      playbackProgress: 0.5,
      readingSpeed: 0.75,
    }
    expect(article.category).toBe('kids')
    expect(article.url).toBeUndefined()
  })
})
```

- [ ] **Step 2: テストを実行して失敗を確認する**

```bash
npx jest lib/__tests__/types.test.ts
```

Expected: FAIL（`lib/types.ts` が存在しないため）

- [ ] **Step 3: 型定義ファイルを作成する**

`lib/types.ts` を作成:

```typescript
export interface Article {
  id: string
  title: string
  content: string
  url?: string
  category: 'adult' | 'kids'
  createdAt: number
  playbackProgress: number
  readingSpeed: number
}
```

- [ ] **Step 4: テストを実行してパスを確認する**

```bash
npx jest lib/__tests__/types.test.ts
```

Expected: PASS（2テスト）

- [ ] **Step 5: コミットする**

```bash
git add lib/types.ts lib/__tests__/types.test.ts
git commit -m "feat: Article型定義を追加"
```

---

## Task 3: IndexedDB層

**Files:**
- Create: `lib/db.ts`
- Test: `lib/__tests__/db.test.ts`

- [ ] **Step 1: テストファイルを作成する**

`lib/__tests__/db.test.ts` を作成:

```typescript
import 'fake-indexeddb/auto'
import {
  getArticles,
  getArticle,
  saveArticle,
  updateProgress,
  deleteArticle,
} from '../db'
import type { Article } from '../types'

const makeArticle = (overrides: Partial<Article> = {}): Article => ({
  id: crypto.randomUUID(),
  title: 'テスト記事',
  content: '本文テキスト',
  category: 'adult',
  createdAt: Date.now(),
  playbackProgress: 0,
  readingSpeed: 1.0,
  ...overrides,
})

describe('db', () => {
  it('初期状態で記事一覧が空配列を返す', async () => {
    const articles = await getArticles()
    expect(articles).toEqual([])
  })

  it('saveArticleで保存した記事をgetArticlesで取得できる', async () => {
    const article = makeArticle({ title: '保存テスト' })
    await saveArticle(article)
    const articles = await getArticles()
    expect(articles).toHaveLength(1)
    expect(articles[0].title).toBe('保存テスト')
  })

  it('getArticlesが新着順（createdAt降順）で返す', async () => {
    const older = makeArticle({ title: '古い記事', createdAt: 1000 })
    const newer = makeArticle({ title: '新しい記事', createdAt: 2000 })
    await saveArticle(older)
    await saveArticle(newer)
    const articles = await getArticles()
    expect(articles[0].title).toBe('新しい記事')
    expect(articles[1].title).toBe('古い記事')
  })

  it('getArticleでIDを指定して1件取得できる', async () => {
    const article = makeArticle({ id: 'test-id-123', title: 'ID取得テスト' })
    await saveArticle(article)
    const found = await getArticle('test-id-123')
    expect(found?.title).toBe('ID取得テスト')
  })

  it('getArticleで存在しないIDはundefinedを返す', async () => {
    const found = await getArticle('non-existent')
    expect(found).toBeUndefined()
  })

  it('updateProgressで進捗と速度を更新できる', async () => {
    const article = makeArticle({ id: 'progress-test' })
    await saveArticle(article)
    await updateProgress('progress-test', 0.5, 1.5)
    const updated = await getArticle('progress-test')
    expect(updated?.playbackProgress).toBe(0.5)
    expect(updated?.readingSpeed).toBe(1.5)
  })

  it('deleteArticleで記事を削除できる', async () => {
    const article = makeArticle({ id: 'delete-test' })
    await saveArticle(article)
    await deleteArticle('delete-test')
    const found = await getArticle('delete-test')
    expect(found).toBeUndefined()
  })
})
```

- [ ] **Step 2: テストを実行して失敗を確認する**

```bash
npx jest lib/__tests__/db.test.ts
```

Expected: FAIL（`lib/db.ts` が存在しないため）

- [ ] **Step 3: IndexedDB操作ファイルを実装する**

`lib/db.ts` を作成:

```typescript
import { openDB } from 'idb'
import type { Article } from './types'

const DB_NAME = 'audioclip'
const DB_VERSION = 1
const STORE = 'articles'

async function getDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      db.createObjectStore(STORE, { keyPath: 'id' })
    },
  })
}

export async function getArticles(): Promise<Article[]> {
  const db = await getDB()
  const all = await db.getAll(STORE)
  return all.sort((a, b) => b.createdAt - a.createdAt)
}

export async function getArticle(id: string): Promise<Article | undefined> {
  const db = await getDB()
  return db.get(STORE, id)
}

export async function saveArticle(article: Article): Promise<void> {
  const db = await getDB()
  await db.put(STORE, article)
}

export async function updateProgress(
  id: string,
  progress: number,
  speed: number
): Promise<void> {
  const db = await getDB()
  const article = await db.get(STORE, id)
  if (article) {
    await db.put(STORE, { ...article, playbackProgress: progress, readingSpeed: speed })
  }
}

export async function deleteArticle(id: string): Promise<void> {
  const db = await getDB()
  await db.delete(STORE, id)
}
```

- [ ] **Step 4: テストを実行してパスを確認する**

```bash
npx jest lib/__tests__/db.test.ts
```

Expected: PASS（7テスト）

- [ ] **Step 5: コミットする**

```bash
git add lib/db.ts lib/__tests__/db.test.ts
git commit -m "feat: IndexedDB CRUD操作を追加"
```

---

## Task 4: Speech API層

**Files:**
- Create: `lib/speech.ts`
- Test: `lib/__tests__/speech.test.ts`

- [ ] **Step 1: テストファイルを作成する**

`lib/__tests__/speech.test.ts` を作成:

```typescript
import { speak, pause, resume, stop } from '../speech'

const mockSpeak = jest.fn()
const mockPause = jest.fn()
const mockResume = jest.fn()
const mockCancel = jest.fn()

beforeEach(() => {
  jest.clearAllMocks()
  Object.defineProperty(window, 'speechSynthesis', {
    value: {
      speak: mockSpeak,
      pause: mockPause,
      resume: mockResume,
      cancel: mockCancel,
    },
    writable: true,
  })
  global.SpeechSynthesisUtterance = jest.fn().mockImplementation((text) => ({
    text,
    lang: '',
    rate: 1,
    onboundary: null,
    onend: null,
  })) as unknown as typeof SpeechSynthesisUtterance
})

describe('speech', () => {
  it('speak()がspeechSynthesis.speak()を呼び出す', () => {
    speak('こんにちは', 1.0, jest.fn())
    expect(mockCancel).toHaveBeenCalledTimes(1)
    expect(mockSpeak).toHaveBeenCalledTimes(1)
  })

  it('speak()のUtteranceにlangとrateが設定される', () => {
    const onProgress = jest.fn()
    speak('テスト', 1.5, onProgress)
    const utterance = mockSpeak.mock.calls[0][0]
    expect(utterance.lang).toBe('ja-JP')
    expect(utterance.rate).toBe(1.5)
  })

  it('pause()がspeechSynthesis.pause()を呼び出す', () => {
    pause()
    expect(mockPause).toHaveBeenCalledTimes(1)
  })

  it('resume()がspeechSynthesis.resume()を呼び出す', () => {
    resume()
    expect(mockResume).toHaveBeenCalledTimes(1)
  })

  it('stop()がspeechSynthesis.cancel()を呼び出す', () => {
    stop()
    expect(mockCancel).toHaveBeenCalledTimes(1)
  })
})
```

- [ ] **Step 2: テストを実行して失敗を確認する**

```bash
npx jest lib/__tests__/speech.test.ts
```

Expected: FAIL（`lib/speech.ts` が存在しないため）

- [ ] **Step 3: speech.tsを実装する**

`lib/speech.ts` を作成:

```typescript
type ProgressCallback = (ratio: number) => void

let currentUtterance: SpeechSynthesisUtterance | null = null

export function speak(
  text: string,
  rate: number,
  onProgress: ProgressCallback
): void {
  window.speechSynthesis.cancel()

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'ja-JP'
  utterance.rate = rate

  const totalLength = text.length

  utterance.onboundary = (event) => {
    const ratio = event.charIndex / totalLength
    onProgress(Math.min(ratio, 1))
  }

  utterance.onend = () => {
    onProgress(1)
    currentUtterance = null
  }

  currentUtterance = utterance
  window.speechSynthesis.speak(utterance)
}

export function pause(): void {
  window.speechSynthesis.pause()
}

export function resume(): void {
  window.speechSynthesis.resume()
}

export function stop(): void {
  window.speechSynthesis.cancel()
  currentUtterance = null
}
```

- [ ] **Step 4: テストを実行してパスを確認する**

```bash
npx jest lib/__tests__/speech.test.ts
```

Expected: PASS（5テスト）

- [ ] **Step 5: コミットする**

```bash
git add lib/speech.ts lib/__tests__/speech.test.ts
git commit -m "feat: Web Speech APIラッパーを追加"
```

---

## Task 5: CORSプロキシ API Route

**Files:**
- Create: `app/api/fetch-article/route.ts`
- Test: `app/api/fetch-article/__tests__/route.test.ts`

- [ ] **Step 1: テストファイルを作成する**

`app/api/fetch-article/__tests__/route.test.ts` を作成:

```typescript
import { POST } from '../route'
import { NextRequest } from 'next/server'

global.fetch = jest.fn()

const makeRequest = (body: object) =>
  new NextRequest('http://localhost/api/fetch-article', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

describe('POST /api/fetch-article', () => {
  beforeEach(() => jest.clearAllMocks())

  it('urlがない場合400を返す', async () => {
    const res = await POST(makeRequest({}))
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.error).toBeDefined()
  })

  it('articleタグからタイトルと本文を取得して返す', async () => {
    const html = `
      <html>
        <head><title>テスト記事タイトル</title></head>
        <body>
          <article><p>本文のテキストです。</p><p>続きの段落。</p></article>
        </body>
      </html>
    `
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      text: async () => html,
    })

    const res = await POST(makeRequest({ url: 'https://example.com/article' }))
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.title).toBe('テスト記事タイトル')
    expect(data.content).toContain('本文のテキストです')
  })

  it('fetchが失敗した場合502を返す', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 404,
    })

    const res = await POST(makeRequest({ url: 'https://example.com/notfound' }))
    expect(res.status).toBe(502)
  })
})
```

- [ ] **Step 2: テストを実行して失敗を確認する**

```bash
npx jest app/api/fetch-article/__tests__/route.test.ts
```

Expected: FAIL（`route.ts` が存在しないため）

- [ ] **Step 3: API Routeを実装する**

`app/api/fetch-article/route.ts` を作成:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import * as cheerio from 'cheerio'

export async function POST(request: NextRequest) {
  let body: { url?: string }

  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'リクエストが不正です' }, { status: 400 })
  }

  const { url } = body

  if (!url || typeof url !== 'string') {
    return NextResponse.json({ error: 'URLが指定されていません' }, { status: 400 })
  }

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000)

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AudioClip/1.0)',
      },
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      return NextResponse.json(
        { error: 'ページの取得に失敗しました' },
        { status: 502 }
      )
    }

    const html = await response.text()
    const $ = cheerio.load(html)

    const title = $('title').first().text().trim() || 'タイトルなし'

    $('script, style, nav, header, footer, aside, [class*="menu"], [class*="sidebar"]').remove()

    const content =
      $('article').text().trim() ||
      $('main').text().trim() ||
      $('body').text().trim()

    const cleanContent = content.replace(/\s+/g, ' ').trim()

    return NextResponse.json({ title, content: cleanContent })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return NextResponse.json({ error: 'タイムアウトしました' }, { status: 504 })
    }
    return NextResponse.json(
      { error: 'ページの内容を取得できませんでした' },
      { status: 500 }
    )
  }
}
```

- [ ] **Step 4: テストを実行してパスを確認する**

```bash
npx jest app/api/fetch-article/__tests__/route.test.ts
```

Expected: PASS（3テスト）

- [ ] **Step 5: コミットする**

```bash
git add app/api/fetch-article/route.ts app/api/fetch-article/__tests__/route.test.ts
git commit -m "feat: URLコンテンツ取得APIルートを追加"
```

---

## Task 6: CategoryChipコンポーネント

**Files:**
- Create: `components/CategoryChip.tsx`
- Test: `components/__tests__/CategoryChip.test.tsx`

- [ ] **Step 1: テストファイルを作成する**

`components/__tests__/CategoryChip.test.tsx` を作成:

```typescript
import { render, screen, fireEvent } from '@testing-library/react'
import CategoryChip from '../CategoryChip'

describe('CategoryChip', () => {
  it('ラベルとアイコンを表示する', () => {
    render(
      <CategoryChip
        label="大人"
        icon="👤"
        isSelected={false}
        onClick={jest.fn()}
      />
    )
    expect(screen.getByText('大人')).toBeInTheDocument()
    expect(screen.getByText('👤')).toBeInTheDocument()
  })

  it('選択状態でbg-amber-400クラスを持つ', () => {
    render(
      <CategoryChip
        label="大人"
        icon="👤"
        isSelected={true}
        onClick={jest.fn()}
      />
    )
    const btn = screen.getByRole('button')
    expect(btn.className).toContain('bg-amber-400')
  })

  it('非選択状態でbg-gray-100クラスを持つ', () => {
    render(
      <CategoryChip
        label="子供"
        icon="👦"
        isSelected={false}
        onClick={jest.fn()}
      />
    )
    const btn = screen.getByRole('button')
    expect(btn.className).toContain('bg-gray-100')
  })

  it('クリック時にonClickが呼ばれる', () => {
    const onClick = jest.fn()
    render(
      <CategoryChip label="大人" icon="👤" isSelected={false} onClick={onClick} />
    )
    fireEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
```

- [ ] **Step 2: テストを実行して失敗を確認する**

```bash
npx jest components/__tests__/CategoryChip.test.tsx
```

Expected: FAIL（ファイルが存在しないため）

- [ ] **Step 3: CategoryChipを実装する**

`components/CategoryChip.tsx` を作成:

```typescript
interface CategoryChipProps {
  label: string
  icon: string
  isSelected: boolean
  onClick: () => void
}

export default function CategoryChip({
  label,
  icon,
  isSelected,
  onClick,
}: CategoryChipProps) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1 px-5 py-2 rounded-full text-sm font-semibold transition-colors duration-150 ${
        isSelected ? 'bg-amber-400 text-white' : 'bg-gray-100 text-gray-600'
      }`}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </button>
  )
}
```

- [ ] **Step 4: テストを実行してパスを確認する**

```bash
npx jest components/__tests__/CategoryChip.test.tsx
```

Expected: PASS（4テスト）

- [ ] **Step 5: コミットする**

```bash
git add components/CategoryChip.tsx components/__tests__/CategoryChip.test.tsx
git commit -m "feat: CategoryChipコンポーネントを追加"
```

---

## Task 7: ArticleCardコンポーネント

**Files:**
- Create: `components/ArticleCard.tsx`
- Test: `components/__tests__/ArticleCard.test.tsx`

- [ ] **Step 1: テストファイルを作成する**

`components/__tests__/ArticleCard.test.tsx` を作成:

```typescript
import { render, screen, fireEvent } from '@testing-library/react'
import ArticleCard from '../ArticleCard'
import type { Article } from '@/lib/types'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}))

const makeArticle = (overrides: Partial<Article> = {}): Article => ({
  id: 'test-id',
  title: 'テスト記事タイトル',
  content: '本文テキスト',
  category: 'adult',
  createdAt: new Date('2026-05-25').getTime(),
  playbackProgress: 0.3,
  readingSpeed: 1.0,
  ...overrides,
})

describe('ArticleCard', () => {
  it('記事タイトルと本文冒頭を表示する', () => {
    render(<ArticleCard article={makeArticle()} onDelete={jest.fn()} />)
    expect(screen.getByText('テスト記事タイトル')).toBeInTheDocument()
    expect(screen.getByText('本文テキスト')).toBeInTheDocument()
  })

  it('大人カテゴリのラベルを表示する', () => {
    render(<ArticleCard article={makeArticle({ category: 'adult' })} onDelete={jest.fn()} />)
    expect(screen.getByText(/大人/)).toBeInTheDocument()
  })

  it('子供カテゴリのラベルを表示する', () => {
    render(<ArticleCard article={makeArticle({ category: 'kids' })} onDelete={jest.fn()} />)
    expect(screen.getByText(/子供/)).toBeInTheDocument()
  })

  it('進捗率30%を表示する', () => {
    render(<ArticleCard article={makeArticle({ playbackProgress: 0.3 })} onDelete={jest.fn()} />)
    expect(screen.getByText('30%')).toBeInTheDocument()
  })

  it('削除ボタンクリックでonDeleteが呼ばれる', () => {
    const onDelete = jest.fn()
    render(<ArticleCard article={makeArticle()} onDelete={onDelete} />)
    fireEvent.click(screen.getByLabelText('削除'))
    expect(onDelete).toHaveBeenCalledWith('test-id')
  })
})
```

- [ ] **Step 2: テストを実行して失敗を確認する**

```bash
npx jest components/__tests__/ArticleCard.test.tsx
```

Expected: FAIL（ファイルが存在しないため）

- [ ] **Step 3: ArticleCardを実装する**

`components/ArticleCard.tsx` を作成:

```typescript
'use client'

import { useRouter } from 'next/navigation'
import type { Article } from '@/lib/types'

interface ArticleCardProps {
  article: Article
  onDelete: (id: string) => void
}

const CATEGORY_CONFIG = {
  adult: { color: '#e8b84b', label: '👤 大人' },
  kids:  { color: '#7bc8a4', label: '👦 子供' },
} as const

export default function ArticleCard({ article, onDelete }: ArticleCardProps) {
  const router = useRouter()
  const { color, label } = CATEGORY_CONFIG[article.category]
  const progressPercent = Math.round(article.playbackProgress * 100)

  return (
    <div
      onClick={() => router.push(`/articles/${article.id}`)}
      style={{ borderLeft: `3px solid ${color}` }}
      className="bg-white rounded-lg p-4 mb-3 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-gray-400">
          {label} · {new Date(article.createdAt).toLocaleDateString('ja-JP')}
        </span>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onDelete(article.id)
          }}
          className="text-gray-300 hover:text-red-400 text-sm transition-colors"
          aria-label="削除"
        >
          ✕
        </button>
      </div>
      <h2 className="font-bold text-base font-serif mb-1 line-clamp-2">
        {article.title}
      </h2>
      <p className="text-sm text-gray-500 line-clamp-2 mb-3">{article.content}</p>
      <div className="flex items-center gap-2">
        <span style={{ color }} className="text-base leading-none">▶</span>
        <div className="flex-1 h-1 rounded-full" style={{ background: '#f0e6d0' }}>
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${progressPercent}%`, backgroundColor: color }}
          />
        </div>
        <span className="text-xs text-gray-400">{progressPercent}%</span>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: テストを実行してパスを確認する**

```bash
npx jest components/__tests__/ArticleCard.test.tsx
```

Expected: PASS（5テスト）

- [ ] **Step 5: コミットする**

```bash
git add components/ArticleCard.tsx components/__tests__/ArticleCard.test.tsx
git commit -m "feat: ArticleCardコンポーネントを追加"
```

---

## Task 8: AddArticleSheetコンポーネント

**Files:**
- Create: `components/AddArticleSheet.tsx`
- Test: `components/__tests__/AddArticleSheet.test.tsx`

- [ ] **Step 1: テストファイルを作成する**

`components/__tests__/AddArticleSheet.test.tsx` を作成:

```typescript
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import AddArticleSheet from '../AddArticleSheet'

global.fetch = jest.fn()

describe('AddArticleSheet', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    Object.defineProperty(global, 'crypto', {
      value: { randomUUID: () => 'test-uuid' },
      writable: true,
    })
  })

  it('キャンセルボタンクリックでonCancelが呼ばれる', () => {
    const onCancel = jest.fn()
    render(<AddArticleSheet onSave={jest.fn()} onCancel={onCancel} />)
    fireEvent.click(screen.getByText('キャンセル'))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('タイトル・本文が空の場合、保存ボタンが無効', () => {
    render(<AddArticleSheet onSave={jest.fn()} onCancel={jest.fn()} />)
    // URLモードで url も空なので保存不可
    const saveBtn = screen.getByText('保存')
    expect(saveBtn).toBeDisabled()
  })

  it('テキストモードでタイトルと本文を入力したら保存ボタンが有効になる', () => {
    render(<AddArticleSheet onSave={jest.fn()} onCancel={jest.fn()} />)
    fireEvent.click(screen.getByText('テキスト入力'))
    fireEvent.change(screen.getByPlaceholderText('タイトルを入力'), {
      target: { value: 'テスト記事' },
    })
    fireEvent.change(screen.getByPlaceholderText('本文を入力してください'), {
      target: { value: '本文テキスト' },
    })
    expect(screen.getByText('保存')).not.toBeDisabled()
  })

  it('テキストモードで保存するとonSaveがArticleを渡して呼ばれる', () => {
    const onSave = jest.fn()
    render(<AddArticleSheet onSave={onSave} onCancel={jest.fn()} />)
    fireEvent.click(screen.getByText('テキスト入力'))
    fireEvent.change(screen.getByPlaceholderText('タイトルを入力'), {
      target: { value: 'マイ記事' },
    })
    fireEvent.change(screen.getByPlaceholderText('本文を入力してください'), {
      target: { value: '本文内容' },
    })
    fireEvent.click(screen.getByText('保存'))
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'マイ記事',
        content: '本文内容',
        category: 'adult',
        playbackProgress: 0,
        readingSpeed: 1.0,
      })
    )
  })

  it('"内容を取得"成功時にタイトルと本文フィールドが埋まる', async () => {
    ;(global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ title: '取得タイトル', content: '取得本文' }),
    })

    render(<AddArticleSheet onSave={jest.fn()} onCancel={jest.fn()} />)
    fireEvent.change(screen.getByPlaceholderText('https://note.com/...'), {
      target: { value: 'https://example.com' },
    })
    fireEvent.click(screen.getByText('内容を取得'))

    await waitFor(() => {
      expect(screen.getByDisplayValue('取得タイトル')).toBeInTheDocument()
    })
  })
})
```

- [ ] **Step 2: テストを実行して失敗を確認する**

```bash
npx jest components/__tests__/AddArticleSheet.test.tsx
```

Expected: FAIL（ファイルが存在しないため）

- [ ] **Step 3: AddArticleSheetを実装する**

`components/AddArticleSheet.tsx` を作成:

```typescript
'use client'

import { useState } from 'react'
import type { Article } from '@/lib/types'
import CategoryChip from './CategoryChip'

interface AddArticleSheetProps {
  onSave: (article: Article) => void
  onCancel: () => void
}

type InputMode = 'url' | 'direct'

export default function AddArticleSheet({ onSave, onCancel }: AddArticleSheetProps) {
  const [mode, setMode] = useState<InputMode>('url')
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [category, setCategory] = useState<'adult' | 'kids'>('adult')
  const [isFetching, setIsFetching] = useState(false)
  const [fetchError, setFetchError] = useState<string | null>(null)

  const canSave =
    mode === 'url'
      ? url.trim() !== '' && title.trim() !== '' && content.trim() !== ''
      : title.trim() !== '' && content.trim() !== ''

  const handleFetch = async () => {
    setIsFetching(true)
    setFetchError(null)
    try {
      const res = await fetch('/api/fetch-article', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })
      const data = await res.json()
      if (!res.ok) {
        setFetchError(data.error || '取得に失敗しました')
        return
      }
      setTitle(data.title)
      setContent(data.content)
    } catch {
      setFetchError('ネットワークエラーが発生しました')
    } finally {
      setIsFetching(false)
    }
  }

  const handleSave = () => {
    const article: Article = {
      id: crypto.randomUUID(),
      title: title.trim(),
      content: content.trim(),
      url: mode === 'url' ? url.trim() : undefined,
      category,
      createdAt: Date.now(),
      playbackProgress: 0,
      readingSpeed: 1.0,
    }
    onSave(article)
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center">
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <button onClick={onCancel} className="text-gray-400 text-sm">
            キャンセル
          </button>
          <h2 className="font-bold text-base">記事を追加</h2>
          <button
            onClick={handleSave}
            disabled={!canSave}
            className="text-amber-500 font-bold text-sm disabled:opacity-30"
          >
            保存
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Mode toggle */}
          <div className="flex rounded-lg overflow-hidden border border-gray-200">
            {(['url', 'direct'] as InputMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2 text-sm font-medium transition-colors ${
                  mode === m ? 'bg-amber-400 text-white' : 'text-gray-500'
                }`}
              >
                {m === 'url' ? 'URLから追加' : 'テキスト入力'}
              </button>
            ))}
          </div>

          {/* URL input */}
          {mode === 'url' && (
            <div className="space-y-2">
              <label className="text-sm text-gray-500">URL</label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://note.com/..."
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-amber-400"
              />
              <button
                onClick={handleFetch}
                disabled={!url.trim() || isFetching}
                className="w-full bg-amber-400 text-white rounded-lg py-2 text-sm font-medium disabled:opacity-40"
              >
                {isFetching ? '取得中...' : '内容を取得'}
              </button>
              {fetchError && (
                <p className="text-red-500 text-xs">{fetchError}</p>
              )}
            </div>
          )}

          {/* Title */}
          <div className="space-y-1">
            <label className="text-sm text-gray-500">タイトル</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="タイトルを入力"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-amber-400"
            />
          </div>

          {/* Content */}
          <div className="space-y-1">
            <label className="text-sm text-gray-500">本文</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="本文を入力してください"
              rows={5}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-amber-400 resize-none"
            />
          </div>

          {/* Category */}
          <div className="space-y-1">
            <label className="text-sm text-gray-500">カテゴリ</label>
            <div className="flex gap-3">
              <CategoryChip
                label="大人"
                icon="👤"
                isSelected={category === 'adult'}
                onClick={() => setCategory('adult')}
              />
              <CategoryChip
                label="子供"
                icon="👦"
                isSelected={category === 'kids'}
                onClick={() => setCategory('kids')}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: テストを実行してパスを確認する**

```bash
npx jest components/__tests__/AddArticleSheet.test.tsx
```

Expected: PASS（5テスト）

- [ ] **Step 5: コミットする**

```bash
git add components/AddArticleSheet.tsx components/__tests__/AddArticleSheet.test.tsx
git commit -m "feat: AddArticleSheetコンポーネントを追加"
```

---

## Task 9: PlayerBarコンポーネント

**Files:**
- Create: `components/PlayerBar.tsx`
- Test: `components/__tests__/PlayerBar.test.tsx`

- [ ] **Step 1: テストファイルを作成する**

`components/__tests__/PlayerBar.test.tsx` を作成:

```typescript
import { render, screen, fireEvent } from '@testing-library/react'
import PlayerBar from '../PlayerBar'

const defaultProps = {
  isPlaying: false,
  progress: 0,
  speed: 1.0,
  onPlayPause: jest.fn(),
  onSpeedChange: jest.fn(),
}

describe('PlayerBar', () => {
  beforeEach(() => jest.clearAllMocks())

  it('再生状態でないとき▶を表示する', () => {
    render(<PlayerBar {...defaultProps} isPlaying={false} />)
    expect(screen.getByLabelText('再生')).toBeInTheDocument()
  })

  it('再生中は⏸を表示する', () => {
    render(<PlayerBar {...defaultProps} isPlaying={true} />)
    expect(screen.getByLabelText('一時停止')).toBeInTheDocument()
  })

  it('再生ボタンクリックでonPlayPauseが呼ばれる', () => {
    const onPlayPause = jest.fn()
    render(<PlayerBar {...defaultProps} onPlayPause={onPlayPause} />)
    fireEvent.click(screen.getByLabelText('再生'))
    expect(onPlayPause).toHaveBeenCalledTimes(1)
  })

  it('速度ボタンクリックでonSpeedChangeが呼ばれる', () => {
    const onSpeedChange = jest.fn()
    render(<PlayerBar {...defaultProps} onSpeedChange={onSpeedChange} />)
    fireEvent.click(screen.getByText('1.5x'))
    expect(onSpeedChange).toHaveBeenCalledWith(1.5)
  })

  it('選択中の速度ボタンがbg-amber-400クラスを持つ', () => {
    render(<PlayerBar {...defaultProps} speed={1.0} />)
    const btn = screen.getByText('1.0x')
    expect(btn.className).toContain('bg-amber-400')
  })
})
```

- [ ] **Step 2: テストを実行して失敗を確認する**

```bash
npx jest components/__tests__/PlayerBar.test.tsx
```

Expected: FAIL

- [ ] **Step 3: PlayerBarを実装する**

`components/PlayerBar.tsx` を作成:

```typescript
const SPEEDS = [0.75, 1.0, 1.5, 2.0]

interface PlayerBarProps {
  isPlaying: boolean
  progress: number
  speed: number
  onPlayPause: () => void
  onSpeedChange: (speed: number) => void
}

export default function PlayerBar({
  isPlaying,
  progress,
  speed,
  onPlayPause,
  onSpeedChange,
}: PlayerBarProps) {
  return (
    <div className="bg-white rounded-2xl p-4 shadow-md">
      <div className="h-1 bg-amber-100 rounded-full mb-4">
        <div
          className="h-full bg-amber-400 rounded-full transition-all"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
      <div className="flex justify-center items-center mb-4">
        <button
          onClick={onPlayPause}
          className="w-12 h-12 bg-amber-400 rounded-full text-white text-xl flex items-center justify-center shadow"
          aria-label={isPlaying ? '一時停止' : '再生'}
        >
          {isPlaying ? '⏸' : '▶'}
        </button>
      </div>
      <div className="flex justify-center gap-2">
        {SPEEDS.map((s) => (
          <button
            key={s}
            onClick={() => onSpeedChange(s)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
              speed === s ? 'bg-amber-400 text-white' : 'bg-gray-100 text-gray-500'
            }`}
          >
            {s}x
          </button>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: テストを実行してパスを確認する**

```bash
npx jest components/__tests__/PlayerBar.test.tsx
```

Expected: PASS（5テスト）

- [ ] **Step 5: コミットする**

```bash
git add components/PlayerBar.tsx components/__tests__/PlayerBar.test.tsx
git commit -m "feat: PlayerBarコンポーネントを追加"
```

---

## Task 10: ページ実装（一覧・再生）

**Files:**
- Create: `app/layout.tsx`, `app/globals.css`, `app/page.tsx`, `app/articles/[id]/page.tsx`

- [ ] **Step 1: app/layout.tsxを実装する**

```typescript
import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'AudioClip',
  description: 'Web記事を音声で聴くアプリ',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'AudioClip',
  },
}

export const viewport: Viewport = {
  themeColor: '#e8b84b',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  )
}
```

- [ ] **Step 2: app/globals.cssを更新する**

`app/globals.css` の先頭3行（Tailwind directives）はそのまま残し、残りのデフォルトCSSを削除する。最終的なファイル:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 3: 記事一覧ページを実装する**

`app/page.tsx` を作成:

```typescript
'use client'

import { useEffect, useState } from 'react'
import type { Article } from '@/lib/types'
import { getArticles, saveArticle, deleteArticle } from '@/lib/db'
import ArticleCard from '@/components/ArticleCard'
import AddArticleSheet from '@/components/AddArticleSheet'

export default function HomePage() {
  const [articles, setArticles] = useState<Article[]>([])
  const [showAddSheet, setShowAddSheet] = useState(false)

  useEffect(() => {
    getArticles().then(setArticles)
  }, [])

  const handleSave = async (article: Article) => {
    await saveArticle(article)
    setArticles(await getArticles())
    setShowAddSheet(false)
  }

  const handleDelete = async (id: string) => {
    await deleteArticle(id)
    setArticles(await getArticles())
  }

  return (
    <main className="min-h-screen" style={{ background: '#faf8f5' }}>
      <header className="bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <h1 className="text-lg font-bold">🎧 AudioClip</h1>
        <button
          onClick={() => setShowAddSheet(true)}
          className="w-8 h-8 bg-amber-400 rounded-full text-white text-xl flex items-center justify-center leading-none"
          aria-label="記事を追加"
        >
          ＋
        </button>
      </header>

      <div className="px-4 py-4">
        {articles.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
            <div className="text-5xl mb-4">🎧</div>
            <p className="font-bold text-gray-700 mb-1">記事がありません</p>
            <p className="text-sm text-gray-400">
              右上の＋ボタンから
              <br />
              URLまたはテキストで記事を追加してください
            </p>
          </div>
        ) : (
          articles.map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
              onDelete={handleDelete}
            />
          ))
        )}
      </div>

      {showAddSheet && (
        <AddArticleSheet
          onSave={handleSave}
          onCancel={() => setShowAddSheet(false)}
        />
      )}
    </main>
  )
}
```

- [ ] **Step 4: 記事再生ページを実装する**

`app/articles/[id]/` ディレクトリを作成し、`app/articles/[id]/page.tsx` を作成:

```typescript
'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import type { Article } from '@/lib/types'
import { getArticle, updateProgress } from '@/lib/db'
import PlayerBar from '@/components/PlayerBar'
import { speak, pause, stop } from '@/lib/speech'

export default function ArticlePage() {
  const router = useRouter()
  const { id } = useParams<{ id: string }>()
  const [article, setArticle] = useState<Article | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [speed, setSpeed] = useState(1.0)

  useEffect(() => {
    getArticle(id).then((a) => {
      if (!a) {
        router.push('/')
        return
      }
      setArticle(a)
      setProgress(a.playbackProgress)
      setSpeed(a.readingSpeed)
    })
    return () => {
      stop()
    }
  }, [id, router])

  const handleProgress = useCallback(
    async (ratio: number) => {
      setProgress(ratio)
      await updateProgress(id, ratio, speed)
    },
    [id, speed]
  )

  const handlePlayPause = () => {
    if (!article) return
    if (isPlaying) {
      pause()
      setIsPlaying(false)
    } else {
      speak(article.content, speed, handleProgress)
      setIsPlaying(true)
    }
  }

  const handleSpeedChange = (newSpeed: number) => {
    setSpeed(newSpeed)
    if (isPlaying && article) {
      stop()
      speak(article.content, newSpeed, handleProgress)
    }
    updateProgress(id, progress, newSpeed)
  }

  if (!article) return null

  const categoryLabel = article.category === 'adult' ? '👤 大人' : '👦 子供'

  return (
    <main className="min-h-screen" style={{ background: '#faf8f5' }}>
      <header className="bg-white border-b border-gray-100 px-4 py-3">
        <button
          onClick={() => router.back()}
          className="text-gray-400 text-sm"
          aria-label="戻る"
        >
          ← 戻る
        </button>
      </header>

      <div className="px-4 py-6 max-w-2xl mx-auto">
        <p className="text-xs text-gray-400 mb-2">
          {categoryLabel} · {new Date(article.createdAt).toLocaleDateString('ja-JP')}
        </p>
        <h1 className="text-2xl font-bold font-serif mb-6 leading-snug">
          {article.title}
        </h1>

        <PlayerBar
          isPlaying={isPlaying}
          progress={progress}
          speed={speed}
          onPlayPause={handlePlayPause}
          onSpeedChange={handleSpeedChange}
        />

        <div className="mt-6 text-base font-serif leading-relaxed text-gray-700 whitespace-pre-wrap">
          {article.content}
        </div>
      </div>
    </main>
  )
}
```

- [ ] **Step 5: 開発サーバーで動作確認する**

```bash
npm run dev
```

ブラウザで `http://localhost:3000` を開き、以下を確認:
- 記事一覧画面が表示される（空状態のメッセージ）
- ＋ボタンで記事追加シートが開く
- テキストモードで記事を保存すると一覧に表示される
- カードをタップすると再生画面に遷移する
- ▶ボタンで音声読み上げが始まる

- [ ] **Step 6: コミットする**

```bash
git add app/layout.tsx app/globals.css app/page.tsx app/articles/
git commit -m "feat: 記事一覧・再生ページを実装"
```

---

## Task 11: PWA設定

**Files:**
- Create: `public/manifest.json`, `public/icons/icon-192.png`, `public/icons/icon-512.png`
- Modify: `next.config.ts`

- [ ] **Step 1: manifest.jsonを作成する**

`public/manifest.json` を作成:

```json
{
  "name": "AudioClip",
  "short_name": "AudioClip",
  "description": "Web記事を音声で聴くアプリ",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#faf8f5",
  "theme_color": "#e8b84b",
  "lang": "ja",
  "icons": [
    {
      "src": "/icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ]
}
```

- [ ] **Step 2: PWAアイコンを生成する**

Node.jsスクリプトでプレースホルダーアイコンを生成する。`scripts/generate-icons.mjs` を作成:

```javascript
import { createCanvas } from 'canvas'
import { writeFileSync, mkdirSync } from 'fs'

mkdirSync('public/icons', { recursive: true })

for (const size of [192, 512]) {
  const canvas = createCanvas(size, size)
  const ctx = canvas.getContext('2d')

  // 背景
  ctx.fillStyle = '#e8b84b'
  ctx.fillRect(0, 0, size, size)

  // 絵文字
  ctx.font = `${size * 0.5}px serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('🎧', size / 2, size / 2)

  writeFileSync(`public/icons/icon-${size}.png`, canvas.toBuffer('image/png'))
  console.log(`Generated icon-${size}.png`)
}
```

```bash
npm install --save-dev canvas
node scripts/generate-icons.mjs
```

> **代替案:** アイコン生成が難しい場合、[favicon.io](https://favicon.io/emoji-favicons/) で🎧アイコンをダウンロードして `public/icons/icon-192.png` と `public/icons/icon-512.png` に配置する。

- [ ] **Step 3: next.config.tsに@ducanh2912/next-pwaを設定する**

`next.config.ts` を以下に置き換える:

```typescript
import type { NextConfig } from 'next'
import withPWA from '@ducanh2912/next-pwa'

const nextConfig: NextConfig = {
  // 必要に応じて追加設定
}

export default withPWA({
  dest: 'public',
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: true,
  disable: process.env.NODE_ENV === 'development',
})(nextConfig)
```

- [ ] **Step 4: ビルドして動作確認する**

```bash
npm run build
npm run start
```

ブラウザで `http://localhost:3000` を開き:
- Chrome DevToolsの「Application」→「Manifest」でPWA設定が読み込まれていることを確認
- 「Application」→「Service Workers」でService Workerが登録されていることを確認
- アドレスバーにインストールアイコンが表示されることを確認

- [ ] **Step 5: コミットする**

```bash
git add public/manifest.json public/icons/ next.config.ts scripts/
git commit -m "feat: PWA設定を追加（manifest・Service Worker・アイコン）"
```

---

## Task 12: Vercelデプロイ

**Files:**
- なし（Vercel CLI使用）

- [ ] **Step 1: Vercel CLIをインストールする（未インストールの場合）**

```bash
npm install -g vercel
```

- [ ] **Step 2: Vercelにログインする**

```bash
vercel login
```

ブラウザが開くのでGitHubアカウントでログイン

- [ ] **Step 3: プロジェクトをVercelにデプロイする**

```bash
vercel
```

対話式プロンプトで以下を選択:
- `Set up and deploy "audioclip"?` → Y
- `Which scope?` → 自分のアカウントを選択
- `Link to existing project?` → N（新規作成）
- `What's your project's name?` → `audioclip`
- `In which directory is your code located?` → `./`

- [ ] **Step 4: デプロイされたURLを確認する**

```bash
vercel --prod
```

表示されたURL（例: `https://audioclip-xxx.vercel.app`）でアクセスし以下を確認:
- 記事一覧が表示される
- テキスト入力で記事を保存できる
- URLから記事を取得できる（note.comやはてなブログのURLで試す）
- 再生ボタンで音声読み上げが動作する
- iOSのSafariで「ホーム画面に追加」できる

- [ ] **Step 5: 最終コミット・タグ付け**

```bash
git add -A
git commit -m "chore: Vercelデプロイ設定を確認"
git tag v1.0.0
```

---

## 全テスト実行コマンド

```bash
npx jest --verbose
```

Expected: 全テストPASS（型定義2・DB7・Speech5・APIルート3・CategoryChip4・ArticleCard5・AddArticleSheet5・PlayerBar5 = 36テスト）
