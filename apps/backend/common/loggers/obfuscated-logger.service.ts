import {
  ConsoleLogger,
  type ConsoleLoggerOptions,
  Injectable,
} from '@nestjs/common';

@Injectable()
export class ObfuscatedLogger extends ConsoleLogger {
  private readonly redactionPatterns: RegExp[] = [
    /"password"\s*:\s*"[^"]*"/gi,
    /"token"\s*:\s*"[^"]*"/gi,
    /"accessToken"\s*:\s*"[^"]*"/gi,
    /"refreshToken"\s*:\s*"[^"]*"/gi,
    /"authorization"\s*:\s*"[^"]*"/gi,
    /"secret"\s*:\s*"[^"]*"/gi,
    /"set-cookie"\s*:\s*"[^"]*"/gi,
    /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
  ];

  constructor();
  constructor(context: string);
  constructor(context: string, options: ConsoleLoggerOptions);
  constructor(context?: string, options?: ConsoleLoggerOptions) {
    if (context && options) {
    super(context, options);
    } else if (context) {
      super(context);
    } else {
      super();
    }
  }

  log(message: unknown, ...optionalParams: unknown[]): void {
    super.log(this.prepare(message), ...optionalParams);
  }

  error(message: unknown, ...optionalParams: unknown[]): void {
    super.error(this.prepare(message), ...optionalParams);
  }

  warn(message: unknown, ...optionalParams: unknown[]): void {
    super.warn(this.prepare(message), ...optionalParams);
  }

  debug(message: unknown, ...optionalParams: unknown[]): void {
    super.debug(this.prepare(message), ...optionalParams);
  }

  verbose(message: unknown, ...optionalParams: unknown[]): void {
    super.verbose(this.prepare(message), ...optionalParams);
  }

  private prepare(message: unknown): string {
    return this.obfuscate(this.serialize(message));
  }

  private serialize(message: unknown): string {
    if (typeof message === 'string') return message;
    if (message instanceof Error) return message.message;
    try {
      return JSON.stringify(message);
    } catch {
      return String(message);
    }
  }

  private obfuscate(value: string): string {
    return this.redactionPatterns.reduce((acc, pattern) => {
      return acc.replace(pattern, (match) => {
        const keyPart = match.includes(':')
          ? match.split(':')[0]
          : match.split(' ')[0];
        const separator = match.includes(':') ? ':' : ' ';
        return `${keyPart}${separator} "***redacted***"`;
      });
    }, value);
  }
}
