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
