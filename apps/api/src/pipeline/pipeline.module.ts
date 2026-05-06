import { Module, forwardRef } from '@nestjs/common'
import { LogsModule } from '../logs/logs.module'
import { CaddyService } from './caddy.service'
import { DockerService } from './docker.service'
import { RailpackService } from './railpack.service'
import { PipelineService } from './pipeline.service'
import { ProcessService } from './process.service'
import { DeploymentsModule } from '../deployments/deployments.module'

@Module({
  imports: [LogsModule, forwardRef(() => DeploymentsModule)],
  providers: [ProcessService, CaddyService, DockerService, RailpackService, PipelineService],
  exports: [PipelineService, DockerService, CaddyService],
})
export class PipelineModule {}

