/** A missing or wrong server setting. Its message names the setting, never its value: it is logged. */
export class ConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ConfigError'
  }
}
