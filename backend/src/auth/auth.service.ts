import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthUser } from './dto/auth.dto';

@Injectable()
export class AuthService {
  verifyToken(token: string): AuthUser {
    // Expected format: "user:{id}"
    if (token.startsWith('user:')) {
      const id = parseInt(token.slice(5));
      if (id > 0) {
        return {
          id,
          first_name: `Player${id % 10000}`,
          username: `player${id}`,
          photo_url: `https://api.dicebear.com/7.x/adventurer/svg?seed=${id}`,
        };
      }
    }
    throw new UnauthorizedException('Invalid auth token');
  }
}
