import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { I18nContext } from 'nestjs-i18n';
import { ParticipanteAuthGuard } from 'src/core/guards/participante-auth.guard';

@Injectable()
export class CheckinAuthGuard extends ParticipanteAuthGuard {
  handleRequest(err: any, user: any, info: any, context: ExecutionContext, status?: any) {
    if (err || !user) {
      const request = context ? context.switchToHttp().getRequest() : null;
      const i18n = request?.i18nContext || I18nContext.current();
      const lang = request?.i18nLang || i18n?.lang || 'pt';

      const message = i18n 
        ? i18n.t('mobile.AUTH.UNAUTHORIZED_CHECKIN', { lang }) 
        : 'Você precisa estar logado para realizar o check-in.';
      throw err || new UnauthorizedException(message);
    }
    return user;
  }
}
