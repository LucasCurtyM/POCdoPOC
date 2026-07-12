import { MailerModule } from '@nestjs-modules/mailer';
import { Module } from '@nestjs/common';
import { EmailService } from './mailer.service';

@Module({
  imports: [
    MailerModule.forRoot({
      transport: {
        host: process.env.NODEMAILER_HOST,
        port: +process.env.NODEMAILER_PORT,
        secure: process.env.NODEMAILER_SECURE === 'true',
        auth: {
          user: process.env.NODEMAILER_EMAIL,
          pass: process.env.NODEMAILER_PASSWORD,
        },
        tls:
          process.env.NODEMAILER_SECURE === 'true'
            ? {
                rejectUnauthorized:
                  process.env.NODEMAILER_REJECT_UNAUTHORIZED === 'true',
              }
            : undefined,
      },
      defaults: {
        from: `"myMobiConf" <${process.env.NODEMAILER_EMAIL}>`,
      },
    }),
  ],
  providers: [EmailService],
  exports: [EmailService],
})
export class MailerConfigModule {}
