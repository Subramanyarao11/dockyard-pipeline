import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { ValidationPipe } from '@nestjs/common'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  app.enableCors({ origin: '*' })
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))
  await app.listen(process.env.API_PORT ?? 3001)
  // eslint-disable-next-line no-console
  console.log(`API running on port ${process.env.API_PORT ?? 3001}`)
}

void bootstrap()

