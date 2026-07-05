import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { fromNodeHeaders } from 'better-auth/node';
import { Request } from 'express';
import { getAuth } from './auth';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

@Injectable()
export class AuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const session = await getAuth().api.getSession({
      headers: fromNodeHeaders(request.headers),
    });
    if (!session) {
      throw new UnauthorizedException('Silakan login terlebih dahulu');
    }
    (request as Request & { user: AuthUser }).user = {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
    };
    return true;
  }
}
