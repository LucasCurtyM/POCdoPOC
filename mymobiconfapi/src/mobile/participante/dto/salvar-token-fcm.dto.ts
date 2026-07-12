import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class SalvarTokenFCM {
  @ApiProperty({
    example:
      'dxZFjPZSSLeAp_Nd6gkYvT:APA91bGFPW_ArGsJ1TP6zKXiVOnl-OdPa9hmLl92B3EEZWZT6e1G9Jze1bR2QIApI4a0Hbu8ug4jHW8ctEnnOsVXQg1Fe2JGtej2ljvsdtouwzjYClIPLJo',
    description: 'token FCM do dispositivo do usuário',
  })
  @IsString()
  @IsNotEmpty()
  token: string;
}
