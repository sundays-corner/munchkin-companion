import { Controller, Post, UseGuards, Req } from '@nestjs/common';
import { AuthGuard } from './auth.guard';

@Controller('auth')
export class AuthController {
  @Post('verify')
  @UseGuards(AuthGuard)
  verify(@Req() req: any) {
    return { ok: true, user: req.user };
  }
}
