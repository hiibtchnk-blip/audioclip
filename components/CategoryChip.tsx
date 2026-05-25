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
