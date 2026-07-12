import { Module } from '@nestjs/common';
import { LandingPageController } from './landing-page.controller';
import { LandingPageService } from './landing-page.service';
import { EmailService } from 'src/core/modules/nodemailer/mailer.service';

@Module({
  controllers: [LandingPageController],
  providers: [LandingPageService, EmailService],
})
export class LandingPageModule {}
