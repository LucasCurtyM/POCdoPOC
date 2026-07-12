import { Module } from '@nestjs/common';
import { SuporteController } from './suporte.controller';
import { SuporteService } from './suporte.service';
import { MailerConfigModule } from 'src/core/modules/nodemailer/mailer.module';

@Module({
  imports: [MailerConfigModule],
  controllers: [SuporteController],
  providers: [SuporteService],
  exports: [SuporteService],
})
export class SuporteModule {}