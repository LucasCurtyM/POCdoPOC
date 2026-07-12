import { Module } from '@nestjs/common';
import { ArtigoController } from './artigo.controller';
import { ArtigoService } from './artigo.service';
import { IaService } from 'src/core/modules/ia/ia.service';
import { AppI18nModule } from 'src/core/i18n/app-i18n.module';

@Module({
  imports: [AppI18nModule],
  controllers: [ArtigoController],
  providers: [ArtigoService, IaService],
})
export class ArtigoModule {}
