import { Inject, Injectable, forwardRef } from '@nestjs/common'
import * as path from 'node:path'
import * as fs from 'node:fs/promises'
import extractZip from 'extract-zip'
import { Deployment } from '@prisma/client'
import { LogsService } from '../logs/logs.service'
import { RailpackService } from './railpack.service'
import { DockerService } from './docker.service'
import { CaddyService } from './caddy.service'
import { ProcessService } from './process.service'
import { DeploymentsService } from '../deployments/deployments.service'

@Injectable()
export class PipelineService {
  constructor(
    @Inject(forwardRef(() => DeploymentsService))
    private deploymentsService: DeploymentsService,
    private logsService: LogsService,
    private railpackService: RailpackService,
    private dockerService: DockerService,
    private caddyService: CaddyService,
    private processService: ProcessService,
  ) {}

  async run(deployment: Deployment): Promise<void> {
    try {
      await this.deploymentsService.updateStatus(deployment.id, 'building')
      const projectDir = await this.prepareSource(deployment)

      await this.logsService.emit(deployment.id, 'Ensuring BuildKit daemon...', 'system')
      await this.dockerService.ensureBuildkit()

      const imageTag = await this.railpackService.build(deployment.id, projectDir)
      await this.deploymentsService.updateStatus(deployment.id, 'deploying', { imageTag })

      const { containerId, port } = await this.dockerService.runContainer(
        deployment.id,
        imageTag,
        deployment.envText ?? undefined,
      )
      await this.deploymentsService.updateStatus(deployment.id, 'deploying', {
        containerId,
        containerPort: port,
      })

      const liveUrl = await this.caddyService.addRoute(deployment.id, port)
      await this.deploymentsService.updateStatus(deployment.id, 'running', { liveUrl })

      await this.logsService.emit(deployment.id, `✅ Deployment live at ${liveUrl}`, 'system')
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      await this.logsService.emit(deployment.id, `❌ Error: ${msg}`, 'error')
      await this.deploymentsService.updateStatus(deployment.id, 'failed', { errorMsg: msg })
    }
  }

  private async prepareSource(deployment: Deployment): Promise<string> {
    const dir = path.join('./deployed', deployment.id)
    await fs.mkdir(dir, { recursive: true })

    if (deployment.sourceType === 'git') {
      await this.logsService.emit(deployment.id, `Cloning ${deployment.source}...`, 'system')
      await this.processService.spawnWithLogs({
        cmd: 'git',
        args: ['clone', deployment.source, dir],
        onStdoutLine: (line) => this.logsService.emit(deployment.id, line, 'info'),
        onStderrLine: (line) => this.logsService.emit(deployment.id, line, 'error'),
      })
      return dir
    }

    await this.logsService.emit(deployment.id, `Extracting upload...`, 'system')
    await extractZip(deployment.source, { dir })
    return dir
  }
}

