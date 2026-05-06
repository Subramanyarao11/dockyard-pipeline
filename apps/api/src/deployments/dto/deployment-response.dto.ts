export type DeploymentStatus =
  | 'pending'
  | 'building'
  | 'deploying'
  | 'running'
  | 'failed'

export interface DeploymentResponse {
  id: string
  name: string
  source: string
  sourceType: 'git' | 'upload'
  status: DeploymentStatus
  imageTag: string | null
  liveUrl: string | null
  errorMsg: string | null
  createdAt: string
  updatedAt: string
}

export interface LogEvent {
  deploymentId: string
  level: 'info' | 'error' | 'system'
  message: string
  timestamp: string
}

