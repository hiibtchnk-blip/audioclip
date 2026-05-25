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
