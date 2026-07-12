import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { EventoPatrocinadores } from 'src/core/entities/evento/evento-patrocinadores.entity';
import { Repository } from 'typeorm';

@Injectable()
export class PatrocinadoresService {
    constructor(
        @InjectRepository(EventoPatrocinadores)
        private readonly eventoPatrocinadoresRepository: Repository<EventoPatrocinadores>,
    ) { }
    async encontrarPatrocinadoresPorEventoMobile(
        idEvento: string
    ): Promise<EventoPatrocinadores[]> {
        const queryBuilder = this.eventoPatrocinadoresRepository.createQueryBuilder(
            'evento_patrocinadores' // Este é o alias principal
        );

        const results = await queryBuilder
            .leftJoin('evento_patrocinadores.imagem', 'imagem') // Use o alias correto
            .select([
                'evento_patrocinadores.id',
                'evento_patrocinadores.nome',
                'evento_patrocinadores.url',
                'evento_patrocinadores.prioridade',
                'evento_patrocinadores.eventoId',
                'imagem.url as patrocinadorImagemUrl',
            ])
            .where('evento_patrocinadores.deletedAt IS NULL')
            .andWhere('evento_patrocinadores.eventoId = :idEvento', { idEvento })
            .orderBy('evento_patrocinadores.prioridade', 'DESC')
            .getRawMany();

        // Transforma os resultados raw em objetos formatados
        const patrocinadores = results.map((result) => ({
            id: result.evento_patrocinadores_id,
            nome: result.evento_patrocinadores_nome,
            url: result.evento_patrocinadores_url,
            prioridade: result.evento_patrocinadores_prioridade,
            eventoId: result.evento_patrocinadores_eventoId,
            patrocinadorImagemUrl: result.patrocinadorimagemurl,
        }));

        return plainToInstance(EventoPatrocinadores, patrocinadores);
    }
}
