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
        {SPEEDS.map((s) => {
          const label = s === 1.0 ? '1.0' : String(s)
          return (
            <button
              key={s}
              onClick={() => onSpeedChange(s)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                speed === s ? 'bg-amber-400 text-white' : 'bg-gray-100 text-gray-500'
              }`}
            >
              {label}x
            </button>
          )
        })}
      </div>
    </div>
  )
}
