import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventoEstandes } from 'src/core/entities/evento/evento-estandes.entity';
import { QrCodeEstandePresenca } from 'src/core/entities/qrcode/qrcode_estande_presenca.entity';

import { IEstandeVisitado } from './interface/estande-visitado.interface';

@Injectable()
export class EstandesService {
  constructor(
    @InjectRepository(EventoEstandes)
    private readonly eventoEstandesRepository: Repository<EventoEstandes>,
    @InjectRepository(QrCodeEstandePresenca)
    private readonly qrCodeEstandePresencaRepository: Repository<QrCodeEstandePresenca>
  ) {}

  async encontrarPorEvento(eventoId: string, participanteId: string): Promise<IEstandeVisitado[]> {
    const estandes = await this.eventoEstandesRepository
      .createQueryBuilder('estande')
      .leftJoinAndSelect('estande.imagem', 'imagem')
      .leftJoinAndSelect('estande.datas', 'datas')
      .leftJoinAndSelect('estande.lugar', 'lugar')
      .loadRelationCountAndMap('estande.visitadoCount', 'estande.presencas', 'presencas', (qb) =>
        qb.andWhere('presencas.participanteId = :participanteId', { participanteId })
      )
      .where('estande.eventoId = :eventoId', { eventoId })
      .andWhere('estande.deletedAt IS NULL')
      .getMany();

    return estandes.map((estande) => ({
      estande,
      visitado: (estande as any).visitadoCount > 0,
    }));
  }
}
