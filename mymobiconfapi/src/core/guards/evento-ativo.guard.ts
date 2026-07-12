import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { EventoAtivoService } from '../modules/evento/evento-ativo.service';

@Injectable()
export class EventoAtivoGuard implements CanActivate {
  constructor(private readonly eventoService: EventoAtivoService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const eventoId = request.params.eventoId || request.body.eventoId;

    if (!eventoId) {
      throw new ForbiddenException('ID do evento é obrigatório');
    }

    const evento = await this.eventoService.findById(eventoId);

    if (!evento?.ativo) {
      throw new ForbiddenException('Evento não está ativo');
    }

    return true; // Permite o acesso
  }
}