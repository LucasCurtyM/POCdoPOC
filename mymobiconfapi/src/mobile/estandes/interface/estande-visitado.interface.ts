import { EventoEstandes } from 'src/core/entities/evento/evento-estandes.entity';

export interface IEstandeVisitado {
  estande: EventoEstandes;
  visitado: boolean;
}
