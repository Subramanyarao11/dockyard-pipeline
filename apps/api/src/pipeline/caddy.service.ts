import { Injectable } from '@nestjs/common'

@Injectable()
export class CaddyService {
  private adminUrl = process.env.CADDY_ADMIN_URL ?? 'http://caddy:2019'
  private originHost = process.env.PUBLIC_HOST ?? 'localhost'

  async addRoute(deploymentId: string, containerPort: number): Promise<string> {
    const routeId = `deploy-${deploymentId}`
    const prefix = `/deploy/${deploymentId}`
    const route = {
      '@id': routeId,
      // Match both `/deploy/<id>` and `/deploy/<id>/...`
      match: [{ path: [`${prefix}`, `${prefix}/*`] }],
      handle: [
        // Make the upstream app think it's mounted at `/`.
        {
          handler: 'rewrite',
          strip_path_prefix: prefix,
        },
        {
          handler: 'reverse_proxy',
          upstreams: [{ dial: `host.docker.internal:${containerPort}` }],
        },
      ],
    }

    const origin = `http://${this.originHost}`
    const existingRes = await fetch(`${this.adminUrl}/config/apps/http/servers/srv0/routes`, {
      headers: { Origin: origin },
    })
    if (!existingRes.ok) {
      const text = await existingRes.text().catch(() => '')
      throw new Error(`Caddy getRoutes failed (${existingRes.status}): ${text}`)
    }
    const existing = (await existingRes.json()) as any[]

    // Caddyfile `handle { ... }` is compiled into a "catch-all" route with a subroute handler.
    // We inject deployment routes into that subroute so they win over the reverse_proxy to our UI/API.
    const catchAllIdx = existing.findIndex(
      (r) =>
        !r?.match &&
        Array.isArray(r?.handle) &&
        r.handle[0]?.handler === 'subroute' &&
        Array.isArray(r.handle[0]?.routes),
    )
    if (catchAllIdx === -1) {
      throw new Error('Caddy catch-all route not found; cannot install deployment route')
    }

    const catchAll = existing[catchAllIdx]
    const subRoutes: any[] = catchAll.handle[0].routes
    const nextSubRoutes = [route, ...subRoutes.filter((sr) => sr?.['@id'] !== routeId)]

    catchAll.handle[0].routes = nextSubRoutes

    const res = await fetch(`${this.adminUrl}/config/apps/http/servers/srv0/routes/${catchAllIdx}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify(catchAll),
    })

    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`Caddy addRoute failed (${res.status}): ${text}`)
    }

    const publicHost = process.env.PUBLIC_HOST ?? 'localhost'
    return `http://${publicHost}/deploy/${deploymentId}`
  }

  async removeRoute(deploymentId: string): Promise<void> {
    const res = await fetch(`${this.adminUrl}/id/deploy-${deploymentId}`, {
      method: 'DELETE',
      headers: { Origin: `http://${this.originHost}` },
    })
    if (!res.ok && res.status !== 404) {
      const text = await res.text().catch(() => '')
      throw new Error(`Caddy removeRoute failed (${res.status}): ${text}`)
    }
  }
}

