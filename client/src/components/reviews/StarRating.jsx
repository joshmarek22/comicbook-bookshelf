const STARS = [1, 2, 3, 4, 5]

// Read-only stars for an average or a single rating (0–5). Fractions fill
// part of a star.
export function Stars({ value, size = 'small', label }) {
  const percent = Math.max(0, Math.min(5, value ?? 0)) * 20
  const sizeClass = size === 'large' ? 'text-xl' : 'text-sm'
  const text = label ?? (value == null ? 'Not rated' : `${Number(value).toFixed(1)} out of 5 stars`)

  return (
    <span aria-label={text} className={`relative inline-block whitespace-nowrap leading-none ${sizeClass}`} role="img">
      <span aria-hidden="true" className="text-line">★★★★★</span>
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 overflow-hidden text-brand"
        style={{ width: `${percent}%` }}
      >
        ★★★★★
      </span>
    </span>
  )
}

// Star picker: a radio group of five stars. Arrow keys move the choice.
// With `clearable`, a Clear button sets the value back to null.
export function StarInput({ label, value, onChange, disabled, clearable = false, size = 'large' }) {
  const sizeClass = size === 'large' ? 'h-9 w-9 text-2xl' : 'h-7 w-7 text-lg'

  function handleKeyDown(event) {
    const current = value ?? 0
    let next = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = Math.min(5, current + 1)
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = Math.max(1, current - 1)
    if (event.key === 'Home') next = 1
    if (event.key === 'End') next = 5
    if (next === null) return
    event.preventDefault()
    onChange(next)
    event.currentTarget.querySelector(`[data-star="${next}"]`)?.focus()
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div aria-label={label} className="flex" onKeyDown={handleKeyDown} role="radiogroup">
        {STARS.map((star) => {
          const filled = value != null && star <= value
          // Roving tab stop: the chosen star, or the first when none is chosen.
          const isTabStop = value == null ? star === 1 : star === value
          return (
            <button
              aria-checked={value === star}
              aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
              className={`flex items-center justify-center rounded-button leading-none focus-visible:outline-2 focus-visible:outline-link disabled:opacity-50 ${sizeClass} ${
                filled ? 'text-brand' : 'text-line hover:text-muted'
              }`}
              data-star={star}
              disabled={disabled}
              key={star}
              onClick={() => onChange(star)}
              role="radio"
              tabIndex={isTabStop ? 0 : -1}
              type="button"
            >
              ★
            </button>
          )
        })}
      </div>
      {clearable && value != null && (
        <button
          className="text-xs text-muted underline underline-offset-4 hover:text-ink disabled:opacity-50"
          disabled={disabled}
          onClick={() => onChange(null)}
          type="button"
        >
          Clear
        </button>
      )}
    </div>
  )
}
