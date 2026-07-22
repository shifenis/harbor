import { ConsoleLogger, Injectable } from '@nestjs/common';

@Injectable()
export class ObfuscatedLogger extends ConsoleLogger {
  // Lista delle chiavi sensibili da mascherare
  private readonly sensitiveKeys = [
    'password',
    'token',
    'secret',
    'authorization',
    'email',
  ];

  log(message: any, context?: string) {
    super.log(this.obfuscate(message), context);
  }

  error(message: any, stack?: string, context?: string) {
    super.error(this.obfuscate(message), stack, context);
  }

  warn(message: any, context?: string) {
    super.warn(this.obfuscate(message), context);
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
      // Regex per trovare pattern tipo "password": "valore" o password=valore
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
