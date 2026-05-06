import { Injectable } from '@nestjs/common'
import { LogsService } from '../logs/logs.service'
import { ProcessService } from './process.service'

@Injectable()
export class RailpackService {
  constructor(
    private logsService: LogsService,
    private processService: ProcessService,
  ) {}

  async build(deploymentId: string, projectDir: string): Promise<string> {
    const imageTag = `deploy-${deploymentId}:latest`

    await this.logsService.emit(
      deploymentId,
      `🔨 Building image ${imageTag} with Railpack...`,
      'system',
    )

    await this.processService.spawnWithLogs({
      cmd: 'railpack',
      args: ['build', '--name', imageTag, projectDir],
      env: {
        BUILDKIT_HOST: 'docker-container://buildkit',
      },
      onStdoutLine: (line) => this.logsService.emit(deploymentId, line, 'info'),
      onStderrLine: (line) => this.logsService.emit(deploymentId, line, 'error'),
    })

    await this.logsService.emit(deploymentId, `📦 Image ${imageTag} built successfully`, 'system')
    return imageTag
  }
}

