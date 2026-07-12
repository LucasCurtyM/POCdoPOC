import { ExtractJwt, Strategy } from 'passport-jwt';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ParticipanteService } from '../../mobile/participante/participante.service';
import { Participante } from '../entities/participante/participante.entity';

@Injectable()
export class ParticipanteJwtStrategy extends PassportStrategy(
  Strategy,
  'participante'
) {
  constructor(private participanteService: ParticipanteService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET,
    });
  }

  async validate(payload: any): Promise<Participante> {
    const participante = await this.participanteService.findById(payload.sub);

    if (!participante) throw new UnauthorizedException('Invalid token');

    return participante;
  }
}
