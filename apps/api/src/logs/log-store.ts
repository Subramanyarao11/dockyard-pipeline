import type { LogEvent } from '../deployments/dto/deployment-response.dto'

export type LogLevel = LogEvent['level']

export function toSseData(event: LogEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`
}

