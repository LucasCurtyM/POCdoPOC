import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, IsNull, Repository, QueryRunner, EntityManager } from 'typeorm';
import { EventoCacheVersion } from 'src/core/entities/evento/evento-cache-version.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';

@Injectable()
export class EventoCacheService {
  private readonly logger = new Logger(EventoCacheService.name);

  constructor(
    @InjectRepository(EventoCacheVersion)
    private readonly cacheRepository: Repository<EventoCacheVersion>,
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>
  ) {}

  async invalidarCache(eventoId: string): Promise<void> {
    let cache = await this.cacheRepository.findOne({
      where: { eventoId },
    });

    if (!cache) {
      cache = this.cacheRepository.create({
        eventoId,
        cacheVersion: 0,
      });
    }

    cache.cacheVersion += 1;
    await this.cacheRepository.save(cache);
  }

  async inicializarCache(
    eventoId: string,
    manager?: EntityManager
  ): Promise<void> {
    const repo = manager
      ? manager.getRepository(EventoCacheVersion)
      : this.cacheRepository;

    const cache = repo.create({
      eventoId,
      cacheVersion: 0,
    });

    await repo.save(cache);
  }

  // para inicializar o cache de todos os eventos, para o Endpoint [TEMPORÁRIO]
  async inicializarCacheTodosEventos(): Promise<{
    inicializados: number;
    jaExistiam: number;
  }> {
    const eventos = await this.eventoRepository.find({
      where: { deletedAt: IsNull() },
      select: ['id'],
    });

    const eventosIds = eventos.map((e) => e.id);

    const registrosExistentes = await this.cacheRepository.find({
      where: eventosIds.map((id) => ({ eventoId: id })),
      select: ['eventoId'],
    });

    const idsExistentes = new Set(registrosExistentes.map((r) => r.eventoId));
    const idsSemRegistro = eventosIds.filter((id) => !idsExistentes.has(id));

    if (idsSemRegistro.length > 0) {
      const novosRegistros = idsSemRegistro.map((eventoId) =>
        this.cacheRepository.create({ eventoId, cacheVersion: 0 })
      );
      await this.cacheRepository.save(novosRegistros);
      this.logger.log(
        `Cache inicializado para ${idsSemRegistro.length} evento(s).`
      );
    }

    return {
      inicializados: idsSemRegistro.length,
      jaExistiam: idsExistentes.size,
    };
  }
}
