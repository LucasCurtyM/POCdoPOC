import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { I18nContext } from 'nestjs-i18n';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { ClienteOrganizadores } from '../entities/cliente/cliente-organizadores.entity';
import { OrganizadorRolesEnum } from '../enum/cliente-organizador-roles.enum';

@Injectable()
export class OrganizadorAuthGuard extends AuthGuard('organizador') {
  constructor(private reflector: Reflector) {
    super();
  }

  handleRequest<TUser = ClienteOrganizadores>(
    err: any,
    user: ClienteOrganizadores,
    info: any,
    context: ExecutionContext,
    status?: any
  ): TUser {
    const request = context ? context.switchToHttp().getRequest() : null;
    const i18n = request?.i18nContext || I18nContext.current();
    const lang = request?.i18nLang || i18n?.lang || 'pt';

    if (err || !user) {
      const message = i18n ? i18n.t('web.AUTH.UNAUTHORIZED', { lang }) : 'Autenticação necessária';
      throw err || new UnauthorizedException(message);
    }

    // Verificação da role
    if (!user.role) {
      const message = i18n ? i18n.t('web.AUTH.PERFIL_NAO_CONFIGURADO', { lang }) : 'Perfil de acesso não configurado';
      throw new ForbiddenException(message);
    }

    const requiredRoles =
      this.reflector.get<OrganizadorRolesEnum[]>(
        'roles',
        context.getHandler()
      ) || [];

    if (requiredRoles.length > 0) {
      const hasRole = requiredRoles.some((role) => user.role.nome === role);
      if (!hasRole) {
        const message = i18n ? i18n.t('web.AUTH.SEM_PERMISSAO', { lang }) : 'Você não tem permissão para acessar o recurso';
        throw new ForbiddenException(message);
      }
    }

    return user as TUser;
  }
}
