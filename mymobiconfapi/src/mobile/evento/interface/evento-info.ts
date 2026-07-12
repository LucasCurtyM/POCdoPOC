import { Evento } from "src/core/entities/evento/evento.entity";

export interface IEventoInfo extends Evento {
    precisaCodigo: boolean;
}

