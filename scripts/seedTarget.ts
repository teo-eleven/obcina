// Who `npm run seed:real` may write to. The Admin SDK writes past the security rules, so nothing here
// is implicit: the project is named on the command line, the emulator must not be set, the
// credentials must be given, and without --confirm the script only shows what it would do.

export interface RealSeedTarget {
  readonly projectId: string
  readonly shouldWrite: boolean
}

const isDemoProject = (id: string) => id.startsWith('demo-')
const PROJECT_ID = /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/

/** Reads `--project <id> [--confirm]`; throws a message that stands alone on anything unclear. */
export function readRealSeedTarget(
  argv: readonly string[],
  env: Readonly<Record<string, string | undefined>>,
): RealSeedTarget {
  const at = argv.indexOf('--project')
  const projectId = at === -1 ? undefined : argv[at + 1]
  if (!projectId || !PROJECT_ID.test(projectId)) {
    throw new Error('Name the project: npm run seed:real -- --project <project-id> [--confirm]')
  }
  if (isDemoProject(projectId)) {
    throw new Error(`"${projectId}" is an emulator project: use npm run seed instead.`)
  }
  if (env.FIRESTORE_EMULATOR_HOST) {
    throw new Error('Refusing to run: FIRESTORE_EMULATOR_HOST is set. Unset it first.')
  }
  // Name the variable, never its value (a path to a key file).
  if (!env.GOOGLE_APPLICATION_CREDENTIALS) {
    throw new Error('Set GOOGLE_APPLICATION_CREDENTIALS to the service account key file first.')
  }
  for (const key of ['GCLOUD_PROJECT', 'GOOGLE_CLOUD_PROJECT']) {
    const named = env[key]
    if (named && named !== projectId) {
      throw new Error(`Refusing to run: ${key} names another project. Unset it first.`)
    }
  }
  return { projectId, shouldWrite: argv.includes('--confirm') }
}
