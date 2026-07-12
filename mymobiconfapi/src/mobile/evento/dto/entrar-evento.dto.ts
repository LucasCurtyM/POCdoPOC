import { ApiProperty } from "@nestjs/swagger";
import { IsOptional, IsString } from "class-validator";


export class SubscribeEventoDto{
    @ApiProperty({
        example: 'abcdfg',
        description: 'código alfanumerico de 6 digitos como código de confirmação do evento',
    })
    @IsOptional()
    @IsString()
    codigo: string;
}