import { Injectable } from '@nestjs/common'
import { spawn } from 'node:child_process'
import * as readline from 'node:readline'

@Injectable()
export class ProcessService {
  spawnWithLogs(opts: {
    cmd: string
    args: string[]
    cwd?: string
    env?: Record<string, string | undefined>
    onStdoutLine: (line: string) => void | Promise<void>
    onStderrLine: (line: string) => void | Promise<void>
  }): Promise<void> {
    return new Promise((resolve, reject) => {
      const proc = spawn(opts.cmd, opts.args, { cwd: opts.cwd, env: { ...process.env, ...(opts.env ?? {}) } })

      const rlOut = readline.createInterface({ input: proc.stdout })
      const rlErr = readline.createInterface({ input: proc.stderr })

      rlOut.on('line', (line) => void opts.onStdoutLine(line))
      rlErr.on('line', (line) => void opts.onStderrLine(line))

      proc.on('error', (err) => reject(err))
      proc.on('close', (code) =>
        code === 0 ? resolve() : reject(new Error(`${opts.cmd} exited with code ${code}`)),
      )
    })
  }
}

