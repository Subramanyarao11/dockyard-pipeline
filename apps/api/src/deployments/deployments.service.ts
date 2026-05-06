import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  forwardRef,
} from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { PrismaService } from '../prisma/prisma.service'
import { PipelineService } from '../pipeline/pipeline.service'
import { DockerService } from '../pipeline/docker.service'
import { CaddyService } from '../pipeline/caddy.service'
import type { CreateDeploymentDto } from './dto/create-deployment.dto'
import type {
  DeploymentResponse,
  DeploymentStatus,
} from './dto/deployment-response.dto'
import { Deployment } from '@prisma/client'

function toResponse(d: Deployment): DeploymentResponse {
  return {
    id: d.id,
    name: d.name,
    source: d.source,
    sourceType: d.sourceType as 'git' | 'upload',
    status: d.status as DeploymentStatus,
    imageTag: d.imageTag ?? null,
    liveUrl: d.liveUrl ?? null,
    errorMsg: d.errorMsg ?? null,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  }
}

@Injectable()
export class DeploymentsService {
  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => PipelineService))
    private pipelineService: PipelineService,
    private dockerService: DockerService,
    private caddyService: CaddyService,
  ) {}

  async create(dto: CreateDeploymentDto, file?: Express.Multer.File): Promise<DeploymentResponse> {
    const sourceType = dto.sourceType
    const source = sourceType === 'git' ? (dto.gitUrl ?? '') : (file?.path ?? '')

    if (!source) {
      throw new BadRequestException(
        sourceType === 'git'
          ? 'Missing gitUrl for sourceType=git'
          : 'Missing uploaded file for sourceType=upload',
      )
    }

    const created = await this.prisma.deployment.create({
      data: {
        name: `deploy-${randomUUID().slice(0, 6)}`,
        source,
        sourceType,
        envText: dto.envText,
        status: 'pending',
      },
    })

    void this.pipelineService.run(created)
    return toResponse(created)
  }

  async findAll(): Promise<DeploymentResponse[]> {
    const rows = await this.prisma.deployment.findMany({ orderBy: { createdAt: 'desc' } })
    return rows.map(toResponse)
  }

  async findOne(id: string): Promise<DeploymentResponse> {
    const row = await this.prisma.deployment.findUnique({ where: { id } })
    if (!row) throw new NotFoundException('Deployment not found')
    return toResponse(row)
  }

  async remove(id: string): Promise<void> {
    const row = await this.prisma.deployment.findUnique({ where: { id } })
    if (!row) return

    if (row.containerId) {
      await this.dockerService.stopAndRemove(row.containerId).catch(() => {})
    }
    await this.caddyService.removeRoute(id).catch(() => {})

    await this.prisma.deployment.delete({ where: { id } }).catch(() => {})
  }

  async updateStatus(
    id: string,
    status: DeploymentStatus,
    extra?: Partial<Deployment>,
  ): Promise<void> {
    await this.prisma.deployment.update({
      where: { id },
      data: { status, ...(extra ?? {}) },
    })
  }
}

