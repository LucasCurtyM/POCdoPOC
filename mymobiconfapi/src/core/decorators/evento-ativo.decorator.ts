import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const EventoAtivo = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.params.eventoId || request.body.eventoId;
  },
);