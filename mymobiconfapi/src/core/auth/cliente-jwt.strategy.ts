import { ExtractJwt, Strategy } from 'passport-jwt';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { OrganizadoresService } from 'src/web/organizadores/organizadores.service';

@Injectable()
export class OrganizadorJwtStrategy extends PassportStrategy(
  Strategy,
  'organizador'
) {
  constructor(private organizadoresService: OrganizadoresService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET,
    });
  }

  async validate(payload: any): Promise<ClienteOrganizadores> {
    const organizador = await this.organizadoresService.findOrganizadorById(
      payload.sub
    );

    if (!organizador) throw new UnauthorizedException('Token inválido');

    if (!organizador.role)
      throw new UnauthorizedException('Permissão não definida');

    return organizador;
  }
}
