import { Test, TestingModule } from '@nestjs/testing';
import { TextoProcessorService } from './texto-processor.service';

describe('TextoProcessorService', () => {
  let service: TextoProcessorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TextoProcessorService],
    }).compile();

    service = module.get<TextoProcessorService>(TextoProcessorService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
