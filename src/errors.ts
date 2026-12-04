export type Path = (string | number)[];

export class GplayError extends Error {
  readonly code: string;
  constructor(message: string, code = 'GPLAY_ERROR') {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

export class HttpError extends GplayError {
  constructor(
    readonly status: number,
    readonly url: string,
  ) {
    super(`Request to Google Play failed with HTTP ${status}: ${url}`, 'HTTP_ERROR');
  }
}

export class NotFoundError extends GplayError {
  readonly status = 404;
  constructor(readonly url: string) {
    super(`Not found (404): ${url}`, 'NOT_FOUND');
  }
}

export class RateLimitError extends GplayError {
  constructor(readonly retryAfterMs?: number) {
    super('Rate limited by Google Play (HTTP 429/503). Slow down or use a proxy.', 'RATE_LIMITED');
  }
}

export class ConsentWallError extends GplayError {
  constructor(readonly url: string) {
    super(
      'Google returned a consent/redirect page instead of Play Store data (common in the EU). ' +
        'Pass a consent cookie via `headers` or use a proxy in another region.',
      'CONSENT_WALL',
    );
  }
}

export class ParseError extends GplayError {
  constructor(
    readonly method: string,
    readonly field: string,
    readonly path: Path,
  ) {
    super(
      `Could not read "${field}" in ${method}() at path ${JSON.stringify(path)}. ` +
        'Google Play probably changed its page format; please open an issue.',
      'PARSE_ERROR',
    );
  }
}
