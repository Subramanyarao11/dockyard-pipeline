import { INestApplication, Injectable, OnModuleInit } from '@nestjs/common'
import { PrismaClient } from '@prisma/client'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    await this.$connect()
  }

  async enableShutdownHooks(app: INestApplication) {
    // Prisma's event typings can be overly strict depending on client/runtime settings.
    // This hook is best-effort and shouldn't block compilation.
    ;(this as unknown as PrismaClient).$on('beforeExit' as never, async () => {
      await app.close()
    })
  }
}

