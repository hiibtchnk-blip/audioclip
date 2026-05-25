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
