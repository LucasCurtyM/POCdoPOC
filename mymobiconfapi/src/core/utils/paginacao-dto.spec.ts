import { validate } from 'class-validator';
import { PaginacaoDto } from './paginacao.dto';

describe('PaginacaoDto', () => {
    it('should pass with valid limit', async () => {
        const dto = new PaginacaoDto();
        dto.limit = 10;
        const errors = await validate(dto);
        expect(errors.length).toBe(0);
    });

    it('should pass with max limit', async () => {
        const dto = new PaginacaoDto();
        dto.limit = 100;
        const errors = await validate(dto);
        expect(errors.length).toBe(0);
    });

    it('should fail when limit exceeds 100', async () => {
        const dto = new PaginacaoDto();
        dto.limit = 101;
        const errors = await validate(dto);
        expect(errors.length).toBeGreaterThan(0);
        expect(errors[0].constraints).toHaveProperty('max');
        expect(errors[0].constraints['max']).toContain('no máximo 100');
    });

    it('should fail when limit is less than 1', async () => {
        const dto = new PaginacaoDto();
        dto.limit = 0;
        const errors = await validate(dto);
        expect(errors.length).toBeGreaterThan(0);
        expect(errors[0].constraints).toHaveProperty('min');
    });
});
