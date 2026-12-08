import { Link } from 'react-router-dom'

function Sidebar({ shelves, isLoading }) {
  return (
    <aside className="mb-6 grid grid-cols-2 gap-3 md:mb-0 md:block">
      <section className="border border-line p-4">
        <h2 className="mb-4 text-section font-bold">My shelves</h2>
        <ul className="m-0 list-none p-0">
          {shelves.map(({ status, label, count }) => (
            <li className="mb-4 flex justify-between last:mb-0" key={status}>
              <Link className="text-link underline underline-offset-4 hover:text-ink" to={`/lists#${status}`}>{label}</Link>
              <span aria-label={`${count} series`}>{isLoading ? '–' : count}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-4 border border-line p-4 max-md:mt-0">
        <h2 className="mb-[10px] text-section font-bold">2026 challenge</h2>
        <div className="h-2 overflow-hidden rounded-full bg-raised"><span className="block h-full bg-cyan" style={{ width: '62%' }} /></div>
        <small className="text-xs text-muted">62 / 100 issues</small>
      </section>
    </aside>
  )
}

export default Sidebar
