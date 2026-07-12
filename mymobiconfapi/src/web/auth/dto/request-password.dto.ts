import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty, IsString } from "class-validator";

export class WebRequestPasswordDTO {
    @ApiProperty({
        example: 'organizador@organizador.com',
        description: 'Email do organizador',
    })
    @IsEmail()
    @IsNotEmpty()
    @IsString()
    emailOrganizador: string;

    @ApiProperty({
        example: "cliente@cliente.com",
        description: "Email do cliente",
    })
    @IsEmail()
    @IsNotEmpty()
    @IsString()
    emailCliente: string;
}