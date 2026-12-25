import { Link } from 'react-router-dom'

function VolumeCard({ volume, detail, authors }) {
  const subtitle = detail
    ?? (Number(volume.count_of_issues) > 0 ? `${volume.count_of_issues} issues` : '')

  return (
    <article className="min-w-0">
      <Link
        className="block no-underline"
        to={`/browse/volumes/${volume.id}`}
      >
        <div className="aspect-[2/3] overflow-hidden border border-line bg-placeholder halftone rounded-cover">
          {volume.image?.small_url && (
            <img
              className="h-full w-full object-cover"
              src={volume.image.small_url}
              alt={`${volume.name || 'Series'} cover`}
              loading="lazy"
            />
          )}
        </div>
        <h2 className="mb-1 mt-3 truncate text-sm font-normal underline">
          {volume.name || 'Untitled series'}
        </h2>
        <p className="m-0 truncate text-xs text-muted">
          {volume.start_year || 'Year unknown'}
          {subtitle && ` · ${subtitle}`}
        </p>
        {authors?.length > 0 && (
          <p className="mt-1 text-xs text-muted">
            By {authors.join(', ')}
          </p>
        )}
      </Link>
    </article>
  )
}

export default VolumeCard
