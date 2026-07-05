import { Global, Module } from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { AuthSeedService } from './auth-seed.service';

@Global()
@Module({
  providers: [AuthGuard, AuthSeedService],
  exports: [AuthGuard],
})
export class AuthModule {}
