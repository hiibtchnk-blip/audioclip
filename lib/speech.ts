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
