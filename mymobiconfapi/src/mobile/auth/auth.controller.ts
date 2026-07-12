import { AuthService } from './auth.service';
import { Body, Controller, Delete, Post, HttpCode } from '@nestjs/common';
import { CadastroDTO } from './dto/cadastro.dto';
import { LoginDTO } from './dto/login.dto';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { RequestPasswordDTO } from './dto/request-password.dto';
import { UpdatePasswordDTO } from './dto/update-password.dto';
import { ExcluirContaDTO } from './dto/excluir-conta.dto';

@ApiTags('MOBILE - Autenticação')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) { }

  @ApiOperation({
    summary: 'Válida a conta de um participante existente no myMobiConf',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna os dados do usuário e o token de acesso para o usuário',
  })
  @HttpCode(200)
  @Post('login')
  async login(@Body() body: LoginDTO) {
    return this.authService.login(body);
  }

  @ApiOperation({ summary: 'Cadastra um usuário no banco de dados' })
  @ApiResponse({
    status: 201,
    description:
      'Retorna os dados do usuário criado e o token de acesso para o usuário',
  })
  @Post('register')
  async cadastro(@Body() body: CadastroDTO) {
    return this.authService.cadastro(body);
  }

  @ApiOperation({ summary: 'Remove um participante da base de dados' })
  @ApiResponse({
    status: 200,
    description: 'Recebe mensagem de conclusão de exclusão de conta',
  })
  @Delete('me')
  async deletarParticipante(@Body() body: ExcluirContaDTO) {
    return this.authService.excluirConta(body);
  }

  @ApiOperation({ summary: 'Realiza solicitação de senha para o participante' })
  @ApiResponse({
    status: 200,
    description: 'Envia uma solicitação de alteração de senha para o servidor',
  })
  @HttpCode(200)
  @Post('password/forgot')
  async requestNewPassword(@Body() body: RequestPasswordDTO) {
    return this.authService.requestNewPassword(body);
  }

  @ApiOperation({ summary: 'Realiza a mudança de senha do participante' })
  @ApiResponse({
    status: 200,
    description: 'Altera a senha do participante efetivamente',
  })
  @HttpCode(200)
  @Post('password/reset')
  async updatePassword(@Body() body: UpdatePasswordDTO) {
    return this.authService.updatePassword(body);
  }

  @ApiOperation({
    summary: 'Renova o acesso do usuário',
  })
  @ApiResponse({
    status: 200,
    description: 'Retorna os respectivos tokens de acesso',
  })
  @HttpCode(200)
  @Post('refresh')
  async refreshToken(@Body() body: { refresh_token: string }) {
    return this.authService.refreshToken(body.refresh_token);
  }
}
