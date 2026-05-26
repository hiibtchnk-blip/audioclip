type ProgressCallback = (ratio: number) => void

let currentUtterance: SpeechSynthesisUtterance | null = null

// デバイス別の高品質日本語音声（優先順）
const PREFERRED_VOICES = [
  'com.apple.voice.enhanced.ja-JP.Kyoko',   // iOS/macOS 拡張版
  'com.apple.voice.premium.ja-JP.Kyoko',    // iOS/macOS プレミアム版
  'Microsoft Nanami Online (Natural) - Japanese (Japan)', // Windows高品質
  'Microsoft Nanami - Japanese (Japan)',     // Windows標準
  'Google 日本語',                           // Android/Chrome
  'Google Japanese',                         // Android/Chrome (英語名)
]

/**
 * 利用可能な中で最も高品質な日本語音声を返す。
 * 見つからない場合は ja-JP の任意の音声、それもなければ null。
 */
function getBestJapaneseVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices()

  // 優先リストの順に探す
  for (const name of PREFERRED_VOICES) {
    const voice = voices.find((v) => v.name === name)
    if (voice) return voice
  }

  // フォールバック: ja-JP の任意の音声（localService優先）
  const jaVoices = voices.filter((v) => v.lang.startsWith('ja'))
  return (
    jaVoices.find((v) => v.localService) ??
    jaVoices[0] ??
    null
  )
}

export function speak(
  text: string,
  rate: number,
  onProgress: ProgressCallback
): void {
  window.speechSynthesis.cancel()

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'ja-JP'
  utterance.rate = rate

  // 高品質音声を設定（取得できた場合のみ）
  const bestVoice = getBestJapaneseVoice()
  if (bestVoice) {
    utterance.voice = bestVoice
  }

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

/**
 * デバッグ用: 利用可能な日本語音声の一覧を返す。
 * ブラウザのコンソールで audioclip_voices() を実行して確認できる。
 */
if (typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).audioclip_voices = () =>
    window.speechSynthesis
      .getVoices()
      .filter((v) => v.lang.startsWith('ja'))
      .map((v) => `${v.name} (${v.lang}) local:${v.localService}`)
}
