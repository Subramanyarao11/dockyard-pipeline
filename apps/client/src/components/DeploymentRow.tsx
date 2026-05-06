import type { DeploymentResponse } from '../types'
import { Badge } from './ui/badge'
import { Button } from './ui/button'

function badgeVariant(status: DeploymentResponse['status']) {
  if (status === 'pending') return 'secondary'
  if (status === 'building') return 'warning'
  if (status === 'deploying') return 'info'
  if (status === 'running') return 'success'
  return 'destructive'
}

export function DeploymentRow({
  d,
  onLogs,
  onDelete,
}: {
  d: DeploymentResponse
  onLogs: () => void
  onDelete: () => void
}) {
  return (
    <tr className="border-t border-border">
      <td className="px-3 py-2">{d.name}</td>
      <td className="px-3 py-2 max-w-[280px] truncate text-muted-foreground">
        {d.sourceType === 'git' ? d.source : 'upload'}
      </td>
      <td className="px-3 py-2">
        <Badge
          variant={badgeVariant(d.status)}
          className={d.status === 'building' || d.status === 'deploying' ? 'animate-pulse' : undefined}
        >
          {d.status}
        </Badge>
      </td>
      <td className="px-3 py-2 font-mono text-xs">
        {d.imageTag ?? '—'}
      </td>
      <td className="px-3 py-2">
        {d.status === 'running' && d.liveUrl ? (
          <a href={d.liveUrl} target="_blank" rel="noreferrer" className="text-sky-400 hover:underline">
            {d.liveUrl}
          </a>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
      <td className="px-3 py-2 text-xs text-muted-foreground">
        {new Date(d.createdAt).toLocaleString()}
      </td>
      <td className="px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={onLogs}>
          Logs
        </Button>
        <Button variant="destructive" size="sm" onClick={onDelete}>
          Delete
        </Button>
        </div>
      </td>
    </tr>
  )
}

