import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class NotificacaoSuporteDto {
  @ApiProperty({ example: 'João Silva', description: 'Nome do participante' })
  @IsString()
  @IsNotEmpty()
  nome: string;

  @ApiProperty({ example: 'joao@email.com', description: 'E-mail do participante' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: '(11) 99999-9999', description: 'Telefone do participante', required: false })
  @IsString()
  @IsOptional()
  telefone?: string;

  @ApiProperty({ example: 'Dúvida sobre certificado', description: 'Assunto da mensagem' })
  @IsString()
  @IsNotEmpty()
  assunto: string;

  @ApiProperty({ example: 'Gostaria de saber como emitir meu certificado.', description: 'Conteúdo da mensagem' })
  @IsString()
  @IsNotEmpty()
  mensagem: string;
}
