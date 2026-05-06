import { Module } from '@nestjs/common'
import { ServeStaticModule } from '@nestjs/serve-static'
import { join } from 'node:path'
import { PrismaModule } from './prisma/prisma.module'
import { LogsModule } from './logs/logs.module'
import { PipelineModule } from './pipeline/pipeline.module'
import { DeploymentsModule } from './deployments/deployments.module'

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', '..', '..', 'apps', 'client', 'dist'),
      exclude: ['/deployments*', '/deploy*', '/api*'],
    }),
    PrismaModule,
    LogsModule,
    PipelineModule,
    DeploymentsModule,
  ],
})
export class AppModule {}

