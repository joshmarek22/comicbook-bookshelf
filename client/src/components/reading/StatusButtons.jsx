const STATUS_LABELS = {
  want_to_read: 'Want to read',
  reading: 'Reading',
  finished: 'Finished',
}

const STATUS_SHORT_LABELS = {
  want_to_read: 'Want',
  reading: 'Reading',
  finished: 'Read',
}

const STATUS_ACTIVE_CLASSES = {
  want_to_read: 'border-status-want bg-status-want text-key',
  reading: 'border-status-reading bg-status-reading text-key',
  finished: 'border-status-read bg-status-read text-key',
}

// Want / Reading / Read toggle for one issue. `current` is null when the
// issue is not on the list yet.
function StatusButtons({ title, current, disabled, onChange, size = 'small' }) {
  const sizeClasses = size === 'large' ? 'h-11 px-3 text-sm' : 'h-9 px-1 text-xs'

  return (
    <div aria-label={`Reading status for ${title}`} className="grid grid-cols-3 gap-1" role="group">
      {Object.entries(STATUS_LABELS).map(([value, label]) => (
        <button
          aria-label={`Set ${label.toLowerCase()} for ${title}`}
          aria-pressed={current === value}
          className={`min-w-0 whitespace-nowrap rounded-full border leading-tight focus-visible:outline-2 focus-visible:outline-link ${sizeClasses} ${
            current === value ? STATUS_ACTIVE_CLASSES[value] : 'border-line text-muted hover:bg-surface'
          }`}
          disabled={disabled}
          key={value}
          onClick={() => onChange(value)}
          title={label}
          type="button"
        >
          {STATUS_SHORT_LABELS[value]}
        </button>
      ))}
    </div>
  )
}

export default StatusButtons
