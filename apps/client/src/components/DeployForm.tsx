import { useState } from 'react'
import { useCreateDeployment } from '../hooks/useDeployments'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'

export function DeployForm() {
  const [mode, setMode] = useState<'git' | 'upload'>('git')
  const [gitUrl, setGitUrl] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [envText, setEnvText] = useState('')
  const create = useCreateDeployment()

  const onSubmit = async () => {
    await create.mutateAsync({
      gitUrl: gitUrl.trim(),
      file: mode === 'upload' ? file ?? undefined : undefined,
      envText: envText.trim().length ? envText : undefined,
    })
    setGitUrl('')
    setFile(null)
    setEnvText('')
  }

  const disabled =
    create.isPending ||
    (mode === 'git' ? gitUrl.trim().length === 0 : file == null)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Deploy a project</CardTitle>
        <CardDescription>Paste a Git URL or upload a zip. Logs stream live over SSE.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={mode} onValueChange={(v) => setMode(v as 'git' | 'upload')}>
          <TabsList>
            <TabsTrigger value="git">Git URL</TabsTrigger>
            <TabsTrigger value="upload">Upload zip</TabsTrigger>
          </TabsList>

          <TabsContent value="git">
            <div className="flex gap-3">
              <Input
                value={gitUrl}
                onChange={(e) => setGitUrl(e.target.value)}
                placeholder="https://github.com/user/repo"
              />
              <Button onClick={() => void onSubmit()} disabled={disabled}>
                {create.isPending ? 'Deploying…' : 'Deploy'}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="upload">
            <div className="flex items-center gap-3">
              <Input type="file" accept=".zip" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              <Button onClick={() => void onSubmit()} disabled={disabled}>
                {create.isPending ? 'Deploying…' : 'Deploy'}
              </Button>
            </div>
          </TabsContent>
        </Tabs>

        <div className="mt-4 space-y-2">
          <div className="text-sm font-medium">Environment variables (optional)</div>
          <Textarea
            value={envText}
            onChange={(e) => setEnvText(e.target.value)}
            placeholder={'JWT_SECRET=...\nDATABASE_URL=...\n# lines starting with # are ignored'}
          />
          <div className="text-xs text-muted-foreground">
            Provide one <code>KEY=VALUE</code> per line. These are passed to the deployed container at runtime.
          </div>
        </div>

        {create.error ? <div className="mt-3 text-sm text-red-400">{String(create.error)}</div> : null}
      </CardContent>
    </Card>
  )
}

