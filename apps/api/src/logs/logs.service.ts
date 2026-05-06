import { Injectable } from '@nestjs/common'
import { Subject, Observable, concat, from } from 'rxjs'
import { filter, map, mergeMap } from 'rxjs/operators'
import { PrismaService } from '../prisma/prisma.service'
import type { LogEvent } from '../deployments/dto/deployment-response.dto'

type DbLogRow = {
  message: string
  level: string
  createdAt: Date
}

@Injectable()
export class LogsService {
  private subject = new Subject<LogEvent>()

  constructor(private prisma: PrismaService) {}

  async emit(
    deploymentId: string,
    message: string,
    level: LogEvent['level'] = 'info',
  ): Promise<void> {
    const event: LogEvent = {
      deploymentId,
      message,
      level,
      timestamp: new Date().toISOString(),
    }

    await this.prisma.log.create({
      data: { deploymentId, message, level },
    })

    this.subject.next(event)
  }

  stream(deploymentId: string): Observable<LogEvent> {
    const historical$ = from(
      this.prisma.log.findMany({
        where: { deploymentId },
        orderBy: { createdAt: 'asc' },
        select: { message: true, level: true, createdAt: true },
      }),
    ).pipe(
      mergeMap((rows) => from(rows as DbLogRow[])),
      map(
        (l): LogEvent => ({
          deploymentId,
          message: l.message,
          level: l.level as LogEvent['level'],
          timestamp: l.createdAt.toISOString(),
        }),
      ),
    )

    const live$ = this.subject.asObservable().pipe(filter((e) => e.deploymentId === deploymentId))
    return concat(historical$, live$)
  }
}

