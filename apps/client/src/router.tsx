import * as React from 'react'
import { RootRoute, Route, Router } from '@tanstack/react-router'
import { DeployForm } from './components/DeployForm'
import { DeploymentList } from './components/DeploymentList'
import { LogViewer } from './components/LogViewer'
import { useDeployments } from './hooks/useDeployments'

function HomePage() {
  const [selectedDeploymentId, setSelectedDeploymentId] = React.useState<string | null>(null)
  const q = useDeployments()

  return (
    <div className="min-h-screen bg-[radial-gradient(1200px_600px_at_20%_0%,rgba(37,99,235,0.25),transparent)]">
      <div className="mx-auto max-w-5xl px-6 py-8">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Build pipeline</h1>
          </div>
          <div className="text-xs text-muted-foreground">
            API base:{' '}
            <span className="font-mono text-foreground/80">
              {import.meta.env.VITE_API_URL ?? 'same-origin'}
            </span>
          </div>
        </div>

        <div className="mt-6">
          <DeployForm />
        </div>

        {q.isError ? (
          <div className="mt-4 text-sm text-red-400">{String(q.error)}</div>
        ) : null}

        <DeploymentList deployments={q.data ?? []} onSelectLogs={setSelectedDeploymentId} />
        <LogViewer deploymentId={selectedDeploymentId} />
      </div>
    </div>
  )
}

const rootRoute = new RootRoute({ component: () => <HomePage /> })
const indexRoute = new Route({ getParentRoute: () => rootRoute, path: '/', component: HomePage })
const routeTree = rootRoute.addChildren([indexRoute])

export const router = new Router({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

