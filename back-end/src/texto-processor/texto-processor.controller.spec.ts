import { Test, TestingModule } from '@nestjs/testing';
import { TextoProcessorController } from './texto-processor.controller';

describe('TextoProcessorController', () => {
  let controller: TextoProcessorController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TextoProcessorController],
    })
      .useMocker(() => ({}))
      .compile();

    controller = module.get<TextoProcessorController>(TextoProcessorController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
