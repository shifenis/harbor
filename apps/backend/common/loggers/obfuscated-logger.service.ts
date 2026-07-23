import { ConsoleLogger, Injectable } from '@nestjs/common';

@Injectable()
export class ObfuscatedLogger extends ConsoleLogger {
  private readonly sensitiveKeys = [
    'password',
    'token',
    'secret',
    'authorization',
    'email',
  ];

  log(message: any, context?: string) {
    const enrichedMessage = this.formatWithContext(message, context);
    super.log(this.obfuscate(enrichedMessage), context);
  }

  error(message: any, stack?: string, context?: string) {
    const enrichedMessage = this.formatWithContext(message, context);
    super.error(this.obfuscate(enrichedMessage), stack, context);
  }

  warn(message: any, context?: string) {
    const enrichedMessage = this.formatWithContext(message, context);
    super.warn(this.obfuscate(enrichedMessage), context);
  }

  debug(message: any, context?: string): void {
    const enrichedMessage = this.formatWithContext(message, context as string);
    super.debug(this.obfuscate(enrichedMessage), context);
  }

  fatal(message: any, stack?: string, context?: string): void {
    const enrichedMessage = this.formatWithContext(message, context);
    super.error(this.obfuscate(enrichedMessage), stack, context);
  }

  private formatWithContext(message: any, context?: string): any {
    if (!context) return message;

    const prefix = `[${context}]`;
    if (typeof message === 'string') {
      return `${prefix} ${message}`;
    }

    // Se il messaggio è un oggetto, inseriamo il contesto come proprietà temporanea
    if (typeof message === 'object' && message !== null) {
      return { _classContext: context, ...message };
    }

    return message;
  }

  private obfuscate(message: any): any {
    if (typeof message === 'string') {
      return this.obfuscateString(message);
    }
    if (typeof message === 'object' && message !== null) {
      return this.obfuscateObject(message);
    }
    return message;
  }

  private obfuscateString(str: string): string {
    let tempStr = str;
    this.sensitiveKeys.forEach((key) => {
      const regex = new RegExp(
        `("${key}"\\s*:\\s*"|${key}\\s*=\\s*)([^"\\s&]+)`,
        'gi',
      );
      tempStr = tempStr.replace(regex, `$1[HIDDEN]`);
    });
    return tempStr;
  }

  private obfuscateObject(obj: any): any {
    const jsonString = JSON.stringify(obj);
    const obfuscatedString = this.obfuscateString(jsonString);
    return JSON.parse(obfuscatedString);
  }
}
