import { Controller, Post } from '@nestjs/common';
import { InternalDevRoute } from '../common/decorators/dev-only.decorators';

@InternalDevRoute()
@Controller('internal')
export class InternalController {
  
  @Post('seed-user')
  async seedUser() {
    return { message: 'User seeded successfully' };
  }
}
