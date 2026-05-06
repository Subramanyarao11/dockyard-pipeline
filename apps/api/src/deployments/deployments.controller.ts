import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import type { Response } from 'express'
import { DeploymentsService } from './deployments.service'
import { LogsService } from '../logs/logs.service'
import { CreateDeploymentDto } from './dto/create-deployment.dto'
import type { DeploymentResponse } from './dto/deployment-response.dto'
import { toSseData } from '../logs/log-store'

@Controller('deployments')
export class DeploymentsController {
  constructor(
    private readonly deploymentsService: DeploymentsService,
    private readonly logsService: LogsService,
  ) {}

  @Post()
  async create(@Body() dto: CreateDeploymentDto): Promise<DeploymentResponse> {
    return this.deploymentsService.create(dto)
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('project', { dest: './uploads' }))
  async createFromUpload(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: Partial<CreateDeploymentDto>,
  ): Promise<DeploymentResponse> {
    if (!file) {
      throw new BadRequestException('Missing multipart file field "project"')
    }
    return this.deploymentsService.create(
      { sourceType: 'upload', envText: dto.envText },
      file,
    )
  }

  @Get()
  async findAll(): Promise<DeploymentResponse[]> {
    return this.deploymentsService.findAll()
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<DeploymentResponse> {
    return this.deploymentsService.findOne(id)
  }

  @Get(':id/logs')
  @Header('Content-Type', 'text/event-stream')
  @Header('Cache-Control', 'no-cache')
  @Header('Connection', 'keep-alive')
  streamLogs(@Param('id') id: string, @Res() res: Response): void {
    res.flushHeaders()

    const sub = this.logsService.stream(id).subscribe({
      next: (event) => {
        res.write(toSseData(event))
      },
      error: () => res.end(),
      complete: () => res.end(),
    })

    res.on('close', () => sub.unsubscribe())
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<void> {
    await this.deploymentsService.remove(id)
  }
}

