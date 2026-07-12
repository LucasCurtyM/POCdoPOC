import { AuthService } from './auth.service';
import { Body, Controller, Post, HttpCode } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { LoginClienteDTO } from './dto/login-cliente.dto';
import { WebRequestPasswordDTO } from './dto/request-password.dto';
import { WebUpdatePasswordDTO } from './dto/update-password.dto';

import { CadastroClienteDTO } from './dto/cadastro-cliente.dto';

@ApiTags('WEB - Autenticação')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @ApiOperation({
    summary: 'Válida a conta de um organizador existente no myMobiConf',
  })
  @ApiResponse({
    status: 200,
    description:
      'Retorna os dados do usuário e o token de acesso para o usuário',
  })
  @Post('login')
  async loginCliente(@Body() body: LoginClienteDTO) {
    return this.authService.loginCliente(body);
  }

  @ApiOperation({ summary: 'Solicita recuperação de senha para o organizador' })
  @ApiResponse({
    status: 200,
    description: 'Envia um token de recuperação de senha para o e-mail do organizador',
  })
  @HttpCode(200)
  @Post('password/forgot')
  async requestNewPassword(@Body() body: WebRequestPasswordDTO) {
    return this.authService.requestNewPassword(body);
  }

  @ApiOperation({ summary: 'Redefine a senha do organizador com o token recebido' })
  @ApiResponse({
    status: 200,
    description: 'Altera a senha do organizador efetivamente',
  })
  @HttpCode(200)
  @Post('password/reset')
  async updatePassword(@Body() body: WebUpdatePasswordDTO) {
    return this.authService.updatePassword(body);
  }
  // @ApiOperation({
  //   summary: 'Renova o acesso do usuário',
  // })
  // @ApiResponse({
  //   status: 201,
  //   description: 'Retorna os respectivos tokens de acesso',
  // })
  // @Post('cliente/refresh')
  // async refreshToken(@Body() body: { refresh_token: string }) {
  //   return this.authService.refreshToken(body.refresh_token);
  // }


  // @ApiOperation({ summary: 'Cadastra um cliente no banco de dados ' })
  // @ApiResponse({
  //   status: 200,
  //   description:
  //     'Retorna os dados do cliente criado e o token de acesso para o cliente.',
  // })
  // @Post('cliente/cadastro')
  // async cadastroCliente(@Body() body: CadastroClienteDTO) {
  //   return this.authService.cadastroCliente(body);
  // }
  @ApiOperation({ summary: 'Cadastra um cliente no banco de dados ' })
  @ApiResponse({
    status: 200,
    description:
      'Retorna os dados do cliente criado e o token de acesso para o cliente.',
  })
  @Post('cliente/cadastro')
  async cadastroCliente(@Body() body: CadastroClienteDTO) {
    return this.authService.cadastroCliente(body);
  }
}
