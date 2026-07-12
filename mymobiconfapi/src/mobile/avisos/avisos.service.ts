import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { EventoAvisos } from 'src/core/entities/evento/evento-avisos.entity';
import { Repository } from 'typeorm';

@Injectable()
export class AvisosService {
    constructor(
        @InjectRepository(EventoAvisos)
        private readonly eventoAvisoRepository: Repository<EventoAvisos>,
    ) { }

    async encontrarAvisosEvento(eventoId: string): Promise<EventoAvisos[]> {
        const avisos = await this.eventoAvisoRepository.find({
            where: { deletedAt: null, eventoId: eventoId },
            order: { createdAt: 'DESC' },
        });
        return plainToInstance(EventoAvisos, avisos);
    }
}
