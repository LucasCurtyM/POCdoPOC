import { MiddlewareConsumer, Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { dataSourceOptions } from './core/database/data-source';
import { WebModule } from './web/web.module';
import { MobileModule } from './mobile/mobile.module';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { CoreGamificacaoModule } from './core/modules/gamificacao/gamificacao.module';
import { MailerConfigModule } from './core/modules/nodemailer/mailer.module';
import { HealthModule } from './core/modules/health/health.module';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ScheduleModule as NestScheduleModule } from '@nestjs/schedule';
import {
  AcceptLanguageResolver,
  HeaderResolver,
  I18nModule,
  QueryResolver,
  I18nMiddleware,
} from 'nestjs-i18n';
import * as path from 'path';
import { AppI18nModule } from './core/i18n/app-i18n.module';
import { BullModule } from '@nestjs/bull';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        const isTlsEnabled = configService.get('SSL') === 'true';
        const redisConfig = {
          host: configService.get('AWS_REDIS_HOST'),
          port: Number(configService.get('AWS_REDIS_PORT')),
          tls: isTlsEnabled ? { rejectUnauthorized: false } : undefined,
          maxRetriesPerRequest: 50, // Increase robustness
        };

        return {
          redis: redisConfig,
        };
      },
      inject: [ConfigService],
    }),
    // LoggerModule.forRoot({
    //   pinoHttp: {
    //     transport:
    //       process.env.NODE_ENV !== 'PRODUCTION'
    //         ? {
    //             target: 'pino-pretty',
    //             options: {
    //               singleLine: true,
    //             },
    //           }
    //         : undefined,
    //   },
    // }),
    TypeOrmModule.forRoot(dataSourceOptions),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: process.env.JWT_SECRET,
        signOptions: {
          expiresIn: '30d',
        },
      }),
      global: true,
    }),
    EventEmitterModule.forRoot(),
    NestScheduleModule.forRoot(),
    MailerConfigModule,
    WebModule,
    MobileModule,
    CoreGamificacaoModule,
    HealthModule,
    I18nModule.forRoot({
      fallbackLanguage: 'pt',
      loaderOptions: {
        path: path.join(__dirname, 'core/i18n'),
      },
      resolvers: [
        new QueryResolver(['lang']),
        new AcceptLanguageResolver(),
        new HeaderResolver(['x-custom-lang']),
      ],
    }),
    AppI18nModule,
  ],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(I18nMiddleware).forRoutes('*');
  }
}
