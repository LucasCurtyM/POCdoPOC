import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString, MaxLength, MinLength } from "class-validator";

export class WebUpdatePasswordDTO {
    @ApiProperty({
        example: "novasenha123",
        description: "Nova senha do organizador",
    })
    @IsNotEmpty()
    @IsString()
    @MinLength(6)
    senha: string;

    @ApiProperty({
        example: "12RG3",
        description: "Token de 5 digitos recebido por e-mail",
    })
    @IsNotEmpty()
    @IsString()
    @MinLength(5)
    @MaxLength(5)
    token: string

}