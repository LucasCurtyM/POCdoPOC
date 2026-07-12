import { Test, TestingModule } from '@nestjs/testing';
import { AppI18nService } from './app-i18n.service';
import { I18nService, I18nContext } from 'nestjs-i18n';

describe('AppI18nService', () => {
  let service: AppI18nService;
  let mockI18nService: any;

  beforeEach(async () => {
    mockI18nService = {
      t: jest.fn().mockImplementation((key, options) => {
        return `${key} translated in ${options.lang}`;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AppI18nService,
        {
          provide: I18nService,
          useValue: mockI18nService,
        },
      ],
    }).compile();

    service = module.get<AppI18nService>(AppI18nService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should translate with current context lang', () => {
    jest.spyOn(I18nContext, 'current').mockReturnValue({ lang: 'es' } as any);
    
    const result = service.t('test.KEY');
    
    expect(mockI18nService.t).toHaveBeenCalledWith('test.KEY', { lang: 'es' });
    expect(result).toBe('test.KEY translated in es');
  });

  it('should fallback to pt if no context', () => {
    jest.spyOn(I18nContext, 'current').mockReturnValue(undefined);
    
    const result = service.t('test.KEY');
    
    expect(mockI18nService.t).toHaveBeenCalledWith('test.KEY', { lang: 'pt' });
    expect(result).toBe('test.KEY translated in pt');
  });

  it('should pass other options', () => {
    jest.spyOn(I18nContext, 'current').mockReturnValue({ lang: 'en' } as any);
    
    const result = service.t('test.KEY', { args: { name: 'Test' } });
    
    expect(mockI18nService.t).toHaveBeenCalledWith('test.KEY', { lang: 'en', args: { name: 'Test' } });
  });
});
