import { Link } from 'react-router-dom'

function BubbleMark({ className = 'h-[26px] w-[30px]' }) {
  return (
    <svg className={`shrink-0 ${className}`} viewBox="0 0 34 30" aria-hidden="true">
      <path
        d="M5 2h24a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H15l-7 6v-6H5a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3z"
        fill="var(--color-brand)"
        stroke="var(--color-key)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M9 9h16M9 15h10" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

function Wordmark({ className = '' }) {
  return (
    <Link
      aria-label="comicreads home"
      className={`inline-flex items-center gap-2 whitespace-nowrap text-wordmark tracking-[-0.03em] text-ink no-underline ${className}`}
      to="/"
    >
      <BubbleMark />
      <span>
        <span className="font-extrabold">comic</span>
        <span className="font-normal">reads</span>
      </span>
    </Link>
  )
}

export default Wordmark
