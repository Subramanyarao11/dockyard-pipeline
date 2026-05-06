import { Injectable } from '@nestjs/common'
import Dockerode from 'dockerode'
import { PrismaService } from '../prisma/prisma.service'

function getPortRange() {
  const start = Number(process.env.CONTAINER_PORT_START ?? 4000)
  const end = Number(process.env.CONTAINER_PORT_END ?? 4999)
  if (!Number.isFinite(start) || !Number.isFinite(end) || start <= 0 || end < start) {
    throw new Error('Invalid CONTAINER_PORT_START/CONTAINER_PORT_END')
  }
  return { start, end }
}

@Injectable()
export class DockerService {
  private docker = new Dockerode({ socketPath: '/var/run/docker.sock' })

  constructor(private prisma: PrismaService) {}

  private parseEnvText(envText?: string): string[] {
    if (!envText) return []
    const out: string[] = []
    for (const rawLine of envText.split(/\r?\n/)) {
      const line = rawLine.trim()
      if (!line || line.startsWith('#')) continue
      const eq = line.indexOf('=')
      if (eq <= 0) continue
      const key = line.slice(0, eq).trim()
      const val = line.slice(eq + 1)
      // Minimal sanity check: env var key must be shell-ish.
      if (!/^[A-Z_][A-Z0-9_]*$/i.test(key)) continue
      out.push(`${key}=${val}`)
    }
    return out
  }

  async ensureBuildkit(): Promise<void> {
    const name = 'buildkit'
    const existing = await this.docker.listContainers({ all: true })
    const match = existing.find((c) => (c.Names ?? []).some((n) => n === `/${name}`))

    if (match?.State === 'running') return

    if (match?.Id) {
      const c = this.docker.getContainer(match.Id)
      await c.start().catch(() => {})
      return
    }

    // Ensure image exists (some Docker setups don't auto-pull on create).
    await this.pullImage('moby/buildkit:latest')

    const container = await this.docker.createContainer({
      Image: 'moby/buildkit:latest',
      name,
      HostConfig: {
        Privileged: true,
        RestartPolicy: { Name: 'unless-stopped' },
      },
    })
    await container.start()
  }

  private async pullImage(image: string): Promise<void> {
    const stream = await this.docker.pull(image)
    await new Promise<void>((resolve, reject) => {
      this.docker.modem.followProgress(stream, (err: unknown) => {
        if (err) reject(err)
        else resolve()
      })
    })
  }

  async runContainer(
    deploymentId: string,
    imageTag: string,
    envText?: string,
  ): Promise<{ containerId: string; port: number }> {
    const port = await this.allocatePort()
    const extraEnv = this.parseEnvText(envText)

    const container = await this.docker.createContainer({
      Image: imageTag,
      name: `deploy-${deploymentId}`,
      ExposedPorts: { '3000/tcp': {} },
      HostConfig: {
        PortBindings: {
          '3000/tcp': [{ HostPort: String(port) }],
        },
        RestartPolicy: { Name: 'unless-stopped' },
      },
      Env: ['NODE_ENV=production', ...extraEnv],
    })

    await container.start()
    return { containerId: container.id, port }
  }

  async stopAndRemove(containerId: string): Promise<void> {
    const container = this.docker.getContainer(containerId)
    await container.stop().catch(() => {})
    await container.remove().catch(() => {})
  }

  private async allocatePort(): Promise<number> {
    const { start, end } = getPortRange()

    const used = await this.prisma.deployment.findMany({
      where: { containerPort: { not: null } },
      select: { containerPort: true },
    })

    const usedSet = new Set<number>(
      (used as Array<{ containerPort: number | null }>)
        .map((d) => d.containerPort)
        .filter((p): p is number => typeof p === 'number'),
    )
    for (let p = start; p <= end; p++) {
      if (!usedSet.has(p)) return p
    }
    throw new Error('No ports available in configured range')
  }
}

