import { Test, TestingModule } from '@nestjs/testing';
import { ReportesAvanzadosController } from './reportes-avanzados.controller';

describe('ReportesAvanzadosController', () => {
  let controller: ReportesAvanzadosController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReportesAvanzadosController],
    })
      .useMocker(() => ({}))
      .compile();

    controller = module.get<ReportesAvanzadosController>(
      ReportesAvanzadosController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
