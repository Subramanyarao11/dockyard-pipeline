import type { DeploymentResponse } from '../types'

const BASE =
  import.meta.env.VITE_API_URL ??
  // When served behind Caddy, use same-origin.
  (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3001')

async function json<T>(r: Response): Promise<T> {
  if (!r.ok) {
    const text = await r.text().catch(() => '')
    throw new Error(text || `HTTP ${r.status}`)
  }
  return (await r.json()) as T
}

export const api = {
  listDeployments: (): Promise<DeploymentResponse[]> =>
    fetch(`${BASE}/deployments`).then((r) => json<DeploymentResponse[]>(r)),

  createFromGit: (gitUrl: string, envText?: string): Promise<DeploymentResponse> =>
    fetch(`${BASE}/deployments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sourceType: 'git', gitUrl, envText }),
    }).then((r) => json<DeploymentResponse>(r)),

  createFromUpload: (file: File, envText?: string): Promise<DeploymentResponse> => {
    const form = new FormData()
    form.append('project', file)
    if (envText && envText.trim().length) form.append('envText', envText)
    return fetch(`${BASE}/deployments/upload`, { method: 'POST', body: form }).then((r) =>
      json<DeploymentResponse>(r),
    )
  },

  deleteDeployment: (id: string): Promise<void> =>
    fetch(`${BASE}/deployments/${id}`, { method: 'DELETE' }).then(() => {}),

  logsUrl: (id: string): string => `${BASE}/deployments/${id}/logs`,
}

