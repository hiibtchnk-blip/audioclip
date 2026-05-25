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
