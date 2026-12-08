// Display title for a Comic Vine issue: its own name, or "Series #12".
export function getIssueTitle(issue, seriesName = issue?.volume?.name) {
  if (issue?.name) return issue.name
  const series = seriesName || 'Series'
  return issue?.issue_number ? `${series} #${issue.issue_number}` : series
}

// The reading-list body that saves this issue under its series.
export function toReadingListEntry(issue, status) {
  const entry = {
    comicVineComicId: issue.id,
    title: getIssueTitle(issue),
    status,
  }
  if (issue.volume?.id) {
    entry.volumeId = issue.volume.id
    entry.volumeTitle = issue.volume.name || `Volume ${issue.volume.id}`
  }
  return entry
}
