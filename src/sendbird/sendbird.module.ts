import { Global, Module } from '@nestjs/common';
import { SendbirdService } from './sendbird.service';
import { SendbirdController } from './sendbird.controller';

@Global()
@Module({
  controllers: [SendbirdController],
  providers: [SendbirdService],
  exports: [SendbirdService],
})
export class SendbirdModule {}
