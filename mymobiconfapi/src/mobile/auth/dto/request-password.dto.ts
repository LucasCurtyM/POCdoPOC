import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class RequestPasswordDTO {
  @ApiProperty({
    example: 'altamiro.belezia@gmail.com',
    description: 'Email do participante',
  })
  @IsNotEmpty()
  @IsString()
  @IsEmail()
  email: string;
}
