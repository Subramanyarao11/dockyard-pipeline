import { useEffect, useMemo, useRef } from 'react'
import { useLogStream } from '../hooks/useLogStream'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'

export function LogViewer({ deploymentId }: { deploymentId: string | null }) {
  const { logs, ended } = useLogStream(deploymentId)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [logs.length])

  const header = useMemo(() => {
    if (!deploymentId) return 'Build Logs'
    return `Build Logs: ${deploymentId.slice(0, 8)}`
  }, [deploymentId])

  return (
    <Card className="mt-6">
      <CardHeader className="flex-row items-baseline justify-between">
        <CardTitle className="text-base">{header}</CardTitle>
        {ended ? <div className="text-xs text-muted-foreground">Streaming ended</div> : null}
      </CardHeader>
      <CardContent>
        <div className="h-72 overflow-auto rounded-md border border-border bg-black/40 p-3 font-mono text-xs leading-relaxed">
          {logs.length === 0 ? (
            <div className="text-muted-foreground">No logs yet</div>
          ) : (
            logs.map((l, i) => {
              const cls =
                l.level === 'error'
                  ? 'text-red-400'
                  : l.level === 'system'
                    ? 'text-cyan-300'
                    : 'text-foreground'
              return (
                <div key={`${l.timestamp}-${i}`} className={cls}>
                  [{new Date(l.timestamp).toLocaleTimeString()}] {l.message}
                </div>
              )
            })
          )}
          <div ref={bottomRef} />
        </div>
      </CardContent>
    </Card>
  )
}

