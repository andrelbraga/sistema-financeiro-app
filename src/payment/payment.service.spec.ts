/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Test, TestingModule } from '@nestjs/testing';
import { PaymentService } from './payment.service';
import { PaymentRepository } from './payment.repository';
import { PaymentMethodEnum } from './enums/payment-method.enum';
import { StatusEnum } from './enums/status.enum';
import { MercadoPagoIntegration } from '../integrations/mercadopago/mercado-pago.integration';

describe('PaymentService', () => {
  let service: PaymentService;
  let repository: Partial<Record<keyof PaymentRepository, jest.Mock>>;

  beforeEach(async () => {
    repository = {
      create: jest.fn(),
      findOne: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentService,
        MercadoPagoIntegration,
        { provide: PaymentRepository, useValue: repository },
      ],
    }).compile();

    service = module.get<PaymentService>(PaymentService);
  });

  it('creates PIX payment with status PENDING', async () => {
    const dto = {
      cpf: '12345678900',
      amount: 10.5,
      description: 'pix payment',
      paymentMethod: PaymentMethodEnum.PIX,
    } as any;

    (repository.create as jest.Mock).mockResolvedValue({
      ...dto,
      id: '1',
      status: StatusEnum.PENDING,
    });

    const result = await service.create(dto);

    expect(repository.create).toHaveBeenCalledTimes(1);
    const calledArg = (repository.create as jest.Mock).mock.calls[0][0];
    expect(calledArg.status).toBe(StatusEnum.PENDING);
    expect(result).toEqual({ ...dto, id: '1', status: StatusEnum.PENDING });
  });

  it('throws NotFoundException when findOne returns null', async () => {
    (repository.findOne as jest.Mock).mockResolvedValue(null);
    await expect(service.findOne('non-existent')).rejects.toThrow();
  });
});
