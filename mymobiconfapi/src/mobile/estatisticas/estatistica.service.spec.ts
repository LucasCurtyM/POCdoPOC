import { Test, TestingModule } from '@nestjs/testing';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { EstatisticaService } from './estatistica.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { Questionario } from 'src/core/entities/questionario/questionario.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { BadRequestException } from '@nestjs/common';
import { EventoComentarios } from 'src/core/entities/evento/evento-comentarios.entity';
import { Duvida } from 'src/core/entities/duvida/duvida.entity';
import { QuestionarioRespostaParticipante } from 'src/core/entities/questionario/questionario-resposta-participante.entity';

describe('EstatisticaService', () => {
    let service: EstatisticaService;
    let mockParticipanteRepository: any;
    let mockEventoRepository: any;
    let mockQuestionarioRepository: any;
    let mockCryptoService: any;

    let mockEntityManager: any;
    let mockAppI18nService: any;

    beforeEach(async () => {
        mockEntityManager = {
            count: jest.fn(),
            find: jest.fn(),
            createQueryBuilder: jest.fn(() => ({
                from: jest.fn().mockReturnThis(),
                innerJoin: jest.fn().mockReturnThis(),
                leftJoin: jest.fn().mockReturnThis(),
                where: jest.fn().mockReturnThis(),
                andWhere: jest.fn().mockReturnThis(),
                getCount: jest.fn().mockResolvedValue(0),
            })),
        };

        mockParticipanteRepository = {
            findOne: jest.fn(),
            manager: mockEntityManager,
        };

        mockEventoRepository = {
            findOne: jest.fn(),
        };

        mockQuestionarioRepository = {
            find: jest.fn(),
        };

        mockCryptoService = {
            descriptografaMaoDupla: jest.fn(),
        };

        mockAppI18nService = {
            t: jest.fn().mockImplementation((key) => key),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                EstatisticaService,
                {
                    provide: getRepositoryToken(Participante),
                    useValue: mockParticipanteRepository,
                },
                {
                    provide: getRepositoryToken(Evento),
                    useValue: mockEventoRepository,
                },
                {
                    provide: getRepositoryToken(Questionario),
                    useValue: mockQuestionarioRepository,
                },
                {
                    provide: CryptoService,
                    useValue: mockCryptoService,
                },
                {
                    provide: AppI18nService,
                    useValue: mockAppI18nService,
                },
            ],
        }).compile();

        service = module.get<EstatisticaService>(EstatisticaService);


    });

    describe('getEstatisticasCompletas', () => {
        it('deve lançar exceção se o evento não for encontrado', async () => {
            mockEventoRepository.findOne.mockResolvedValue(null);

            await expect(
                service.getEstatisticasCompletas('evento1', 'participante1')
            ).rejects.toThrow(BadRequestException);
        });

        it('deve lançar exceção se o participante não for encontrado', async () => {
            mockEventoRepository.findOne.mockResolvedValue({ id: 'evento1' });
            mockParticipanteRepository.findOne.mockResolvedValue(null);

            await expect(
                service.getEstatisticasCompletas('evento1', 'participante1')
            ).rejects.toThrow(BadRequestException);
        });

        it('deve retornar estatísticas completas corretamente', async () => {
            const eventoMock = { id: 'evento1' };
            const participanteMock = {
                id: 'participante1',
                dados: {
                    nome: 'nome_enc',
                    email: 'email',
                    telefone: '123',
                    estado: 'ES',
                    cidade: 'Vitória',
                    setor: 'TI',
                    escolaridade: 'Superior',
                },
            };

            mockEventoRepository.findOne.mockResolvedValue(eventoMock);
            mockParticipanteRepository.findOne.mockResolvedValue(participanteMock);
            mockCryptoService.descriptografaMaoDupla.mockReturnValue('Participante Teste');

            // Mocks para queries via manager
            mockEntityManager.count.mockResolvedValue(5); // totalComentarios
            mockEntityManager.find.mockImplementation((entity) => {
                if (entity === Duvida) {
                    return Promise.resolve([
                        { lida: true },
                        { lida: false },
                        { lida: true },
                    ]);
                }
                if (entity === QuestionarioRespostaParticipante) {
                    return Promise.resolve([
                        { id: 'r1', pergunta: { id: 'p1' }, resposta: 'resp' }
                    ]);
                }
                return Promise.resolve([]);
            });

            // Mocks para createQueryBuilder (atividades, checkins e estandes)
            mockEntityManager.createQueryBuilder
                .mockReturnValueOnce({ // Atividades
                    leftJoin: jest.fn().mockReturnThis(),
                    where: jest.fn().mockReturnThis(),
                    andWhere: jest.fn().mockReturnThis(),
                    getCount: jest.fn().mockResolvedValue(3),
                })
                .mockReturnValueOnce({ // Checkins
                    leftJoin: jest.fn().mockReturnThis(),
                    where: jest.fn().mockReturnThis(),
                    andWhere: jest.fn().mockReturnThis(),
                    getCount: jest.fn().mockResolvedValue(2),
                })
                .mockReturnValueOnce({ // Estandes
                    from: jest.fn().mockReturnThis(),
                    innerJoin: jest.fn().mockReturnThis(),
                    where: jest.fn().mockReturnThis(),
                    andWhere: jest.fn().mockReturnThis(),
                    getCount: jest.fn().mockResolvedValue(4),
                });

            mockQuestionarioRepository.find.mockResolvedValue([
                {
                    id: 'q1',
                    perguntas: [{ id: 'p1' }]
                }
            ]);

            const result = await service.getEstatisticasCompletas('evento1', 'participante1');

            expect(result).toEqual({
                nomeParticipante: 'Participante Teste',
                totalComentarios: 5,
                duvidas: {
                    total: 3,
                    lidas: 2,
                },
                totalAtividadesInscritas: 3,
                totalCheckIns: 2,
                perfilPreenchido: true,
                totalQuestionariosRespondidos: 1,
                totalEstandesVisitados: 4,
            });
        });

        it('deve identificar perfil incompleto', async () => {
            const eventoMock = { id: 'evento1' };
            const participanteMock = {
                id: 'participante1',
                dados: {
                    nome: 'nome_enc',
                    // Missing other fields
                },
            };

            mockEventoRepository.findOne.mockResolvedValue(eventoMock);
            mockParticipanteRepository.findOne.mockResolvedValue(participanteMock);
            mockCryptoService.descriptografaMaoDupla.mockReturnValue('Participante Teste');

            mockEntityManager.count.mockResolvedValue(0);
            mockEntityManager.find.mockResolvedValue([]);
            mockEntityManager.createQueryBuilder.mockReturnValue({
                from: jest.fn().mockReturnThis(),
                innerJoin: jest.fn().mockReturnThis(),
                leftJoin: jest.fn().mockReturnThis(),
                where: jest.fn().mockReturnThis(),
                andWhere: jest.fn().mockReturnThis(),
                getCount: jest.fn().mockResolvedValue(0),
            });
            mockQuestionarioRepository.find.mockResolvedValue([]);

            const result = await service.getEstatisticasCompletas('evento1', 'participante1');

            expect(result.perfilPreenchido).toBe(false);
        });
    });
});
