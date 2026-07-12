import {IsOptional, IsInt, Min, IsEnum, IsString, IsArray, IsDateString} from 'class-validator';
import {Transform, Type} from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

const transformToArray = ({ value }: { value: string | string[] }): string[] => {
    if (typeof value === 'string') {
        return value.split(',').map(item => item.trim());
    }
    if (Array.isArray(value)) {
        return value.map(item => String(item).trim());
    }
    return [];
};


export enum OrderEnum {
    ASC = 'ASC',
    DESC = 'DESC',
}

export class IFilterAtividadesDto {
    @ApiProperty({
        description: 'Ordem dos resultados (ASC para crescente, DESC para decrescente)',
        required: false,
        default: OrderEnum.DESC,
        enum: OrderEnum,
    })
    @IsOptional()
    @IsEnum(OrderEnum, { message: 'A ordem deve ser ASC ou DESC.' })
    order?: OrderEnum = OrderEnum.DESC;
    @ApiProperty({
        description: 'Termo de busca para filtrar os resultados',
        required: false,
        type: String,
    })
    @IsOptional()
    @IsString({ message: 'O termo de busca deve ser um texto.'})
    search?: string;

    @ApiProperty({
        description: 'Filtra por um ou mais dias. Formato: YYYY-MM-DD. Pode ser separado por vírgula.',
        required: false,
        type: String,
        example: '2025-08-23,2025-08-24',
    })
    @IsOptional()
    @Transform(transformToArray)
    @IsArray()
    @IsDateString({}, {
        each: true,
        message: 'Cada dia deve estar no formato YYYY-MM-DD.',
    })
    dias?: string[];

    @ApiProperty({
        description: 'Filtra por uma ou mais tags. Pode ser separado por vírgula.',
        required: false,
        type: String,
        example: 'tecnologia,inovacao',
    })
    @IsOptional()
    @Transform(transformToArray)
    @IsArray()
    @IsString({ each: true })
    tags?: string[];
}
