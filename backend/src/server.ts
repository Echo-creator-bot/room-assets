import { buildApp } from './app.js'

const PORT = Number(process.env.PORT ?? 3000)

async function main() {
  const app = await buildApp()

  try {
    await app.listen({ host: '0.0.0.0', port: PORT })
  } catch (err) {
    app.log.error(err)
    process.exit(1)
  }

  const shutdown = async (signal: string) => {
    app.log.info(`Received ${signal}, shutting down...`)
    try {
      await app.close()
      process.exit(0)
    } catch (err) {
      app.log.error(err)
      process.exit(1)
    }
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

main()