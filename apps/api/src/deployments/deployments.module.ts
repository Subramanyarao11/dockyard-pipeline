import { Module, forwardRef } from '@nestjs/common'
import { DeploymentsController } from './deployments.controller'
import { DeploymentsService } from './deployments.service'
import { LogsModule } from '../logs/logs.module'
import { PipelineModule } from '../pipeline/pipeline.module'

@Module({
  imports: [LogsModule, forwardRef(() => PipelineModule)],
  controllers: [DeploymentsController],
  providers: [DeploymentsService],
  exports: [DeploymentsService],
})
export class DeploymentsModule {}

