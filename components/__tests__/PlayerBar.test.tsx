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
