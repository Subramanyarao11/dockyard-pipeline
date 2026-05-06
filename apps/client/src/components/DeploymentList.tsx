import type { DeploymentResponse } from '../types'
import { DeploymentRow } from './DeploymentRow'
import { useDeleteDeployment } from '../hooks/useDeployments'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'

export function DeploymentList({
  deployments,
  onSelectLogs,
}: {
  deployments: DeploymentResponse[]
  onSelectLogs: (id: string) => void
}) {
  const del = useDeleteDeployment()

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>Deployments</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full min-w-[980px] border-collapse text-sm">
            <thead className="bg-muted/40">
              <tr className="text-left text-xs text-muted-foreground">
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">Source</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Image Tag</th>
                <th className="px-3 py-2 font-medium">Live URL</th>
                <th className="px-3 py-2 font-medium">Created</th>
                <th className="px-3 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="[&_tr:hover]:bg-muted/20">
              {deployments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-4 text-muted-foreground">
                    No deployments yet
                  </td>
                </tr>
              ) : (
                deployments.map((d) => (
                  <DeploymentRow
                    key={d.id}
                    d={d}
                    onLogs={() => onSelectLogs(d.id)}
                    onDelete={() => void del.mutateAsync(d.id)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}

