import { useEffect, useRef, useState } from 'react'
import { api } from '../api/client'
import type { LogEvent } from '../types'

export function useLogStream(deploymentId: string | null) {
  const [logs, setLogs] = useState<LogEvent[]>([])
  const [ended, setEnded] = useState(false)
  const esRef = useRef<EventSource | null>(null)

  useEffect(() => {
    if (!deploymentId) return
    setLogs([])
    setEnded(false)

    const es = new EventSource(api.logsUrl(deploymentId))
    esRef.current = es

    es.onmessage = (e) => {
      const event: LogEvent = JSON.parse(e.data)
      setLogs((prev) => [...prev, event])
    }

    es.onerror = () => {
      setEnded(true)
      es.close()
    }

    return () => {
      es.close()
      esRef.current = null
    }
  }, [deploymentId])

  return { logs, ended }
}

