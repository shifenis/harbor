import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('healthz')
  healthz(): string {
    return this.appService.healthz();
  }

  @Get('db')
  async dbHealthz(): Promise<string> {
    return await this.appService.dbHealthz();
  }
}
