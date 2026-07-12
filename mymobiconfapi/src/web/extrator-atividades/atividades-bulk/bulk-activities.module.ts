import { Module } from '@nestjs/common';
import { BulkActivitiesService } from './bulk-activities.service';
import { BulkActivitiesController } from './bulk-activities.controller';
import { AtividadeModule } from '../../atividade/atividade.module';

@Module({
  imports: [AtividadeModule],
  controllers: [BulkActivitiesController],
  providers: [BulkActivitiesService],
})
export class BulkActivitiesModule {}
