import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { PaymentMethodEnum } from './enums/payment-method.enum';

describe('PaymentController', () => {
  let controller: PaymentController;
  let service: Partial<Record<keyof PaymentService, jest.Mock>>;

  beforeEach(() => {
    service = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
    } as any;

    controller = new PaymentController(service as unknown as PaymentService);
  });

  it('should call service.create on create', async () => {
    const dto: CreatePaymentDto = {
      cpf: '12345678900',
      amount: 10,
      description: 'test',
      paymentMethod: PaymentMethodEnum.PIX,
    } as any;

    (service.create as jest.Mock).mockResolvedValue({
      id: '1',
      ...dto,
      status: 'PENDING',
    });

    const res = await controller.create(dto);

    expect(service.create).toHaveBeenCalledWith(dto);
    expect(res).toHaveProperty('id', '1');
  });

  it('should call service.findAll with filters', async () => {
    (service.findAll as jest.Mock).mockResolvedValue([]);
    await controller.findAll('11122233344', 'PIX');
    expect(service.findAll).toHaveBeenCalledWith({
      cpf: '11122233344',
      paymentMethod: 'PIX',
    });
  });

  it('should call service.findOne with numeric id', async () => {
    (service.findOne as jest.Mock).mockResolvedValue({ id: '1' });
    await controller.findOne('1');
    expect(service.findOne).toHaveBeenCalledWith(1);
  });

  it('should call service.update with numeric id and dto', async () => {
    const dto: UpdatePaymentDto = { status: undefined } as any;
    (service.update as jest.Mock).mockResolvedValue({ id: '1' });
    await controller.update('1', dto);
    expect(service.update).toHaveBeenCalledWith(1, dto);
  });
});
