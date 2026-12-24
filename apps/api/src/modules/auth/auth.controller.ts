import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { type TokenRequest, tokenRequestSchema, type TokenResponse } from '@road-safety/contracts';
import { Public } from './access/auth.decorators.js';
import { AuthService } from './auth.service.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** Rate limited, to slow down password guessing. */
  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('token')
  @HttpCode(200)
  signIn(@Body({ schema: tokenRequestSchema }) credentials: TokenRequest): Promise<TokenResponse> {
    return this.auth.signIn(credentials);
  }
}
