import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Evento } from 'src/core/entities/evento/evento.entity';

@Injectable()
export class EventoAtivoService {
  constructor(
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
  ) {}

  async findById(eventoId: string): Promise<Evento | null> {
    return this.eventoRepository.findOne({ where: { id: eventoId } });
  }
}