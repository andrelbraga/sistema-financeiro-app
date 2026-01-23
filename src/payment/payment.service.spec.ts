import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { PaymentRepository } from './payment.repository';
import { PaymentMethodEnum } from './enums/payment-method.enum';
import { StatusEnum } from './enums/status.enum';
import { MercadoPagoIntegration } from '../integrations/mercadopago/mercado-pago.integration';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { Payment } from './entities/payment.entity';
import {
  MercadoPagoStatusEnum,
  WebhookMercadoPagoDto,
} from './dto/webhook-mercadopago.dto';

describe('PaymentService', () => {
  let service: PaymentService;
  let repository: Partial<Record<keyof PaymentRepository, jest.Mock>>;
  let mercadoPago: Partial<Record<keyof MercadoPagoIntegration, jest.Mock>>;

  beforeEach(async () => {
    repository = {
      create: jest.fn(),
      findOne: jest.fn(),
      findAll: jest.fn(),
      update: jest.fn(),
    } as any;

    mercadoPago = {
      createPreference: jest.fn(),
      getPaymentInfo: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentService,
        { provide: PaymentRepository, useValue: repository },
        { provide: MercadoPagoIntegration, useValue: mercadoPago },
      ],
    }).compile();

    service = module.get<PaymentService>(PaymentService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create PIX payment with status PENDING', async () => {
      const dto: CreatePaymentDto = {
        cpf: '12345678900',
        amount: 10.5,
        description: 'pix payment',
        paymentMethod: PaymentMethodEnum.PIX,
      };

      const expectedPayment = {
        ...dto,
        id: '1',
        status: StatusEnum.PENDING,
      };

      (repository.create as jest.Mock).mockResolvedValue(expectedPayment);

      const result = await service.create(dto);

      expect(repository.create).toHaveBeenCalledTimes(1);
      const calledArg = (repository.create as jest.Mock).mock.calls[0][0];
      expect(calledArg.status).toBe(StatusEnum.PENDING);
      expect(calledArg.paymentMethod).toBe(PaymentMethodEnum.PIX);
      expect(result).toEqual(expectedPayment);
    });

    it('should create CREDIT_CARD payment with status PENDING and create MP preference', async () => {
      const dto: CreatePaymentDto = {
        cpf: '98765432100',
        amount: 50.0,
        description: 'credit card payment',
        paymentMethod: PaymentMethodEnum.CREDIT_CARD,
      };

      const createdPayment: Payment = {
        ...dto,
        id: '2',
        status: StatusEnum.PENDING,
      } as Payment;

      const mpPreference = {
        reference_id: '2',
        init_point: 'https://mercadopago.com/checkout',
      };

      (repository.create as jest.Mock).mockResolvedValue(createdPayment);
      (mercadoPago.createPreference as jest.Mock).mockResolvedValue(
        mpPreference,
      );

      const result = await service.create(dto);

      expect(repository.create).toHaveBeenCalledTimes(1);
      const calledArg = (repository.create as jest.Mock).mock.calls[0][0];
      expect(calledArg.status).toBe(StatusEnum.PENDING);
      expect(calledArg.paymentMethod).toBe(PaymentMethodEnum.CREDIT_CARD);

      expect(mercadoPago.createPreference).toHaveBeenCalledTimes(1);
      expect(mercadoPago.createPreference).toHaveBeenCalledWith(createdPayment);

      expect(result).toEqual({
        payment: createdPayment,
        preference: mpPreference,
      });
    });

    it('should throw error for unsupported payment method', async () => {
      const dto: CreatePaymentDto = {
        cpf: '11111111111',
        amount: 100.0,
        description: 'unsupported payment',
        paymentMethod: 'BITCOIN' as PaymentMethodEnum,
      };

      await expect(service.create(dto)).rejects.toThrow(
        'Metodo de pagamento não suportado.',
      );

      expect(repository.create).not.toHaveBeenCalled();
      expect(mercadoPago.createPreference).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return all payments without filters', async () => {
      const payments: Payment[] = [
        {
          id: '1',
          cpf: '12345678900',
          amount: 10.5,
          description: 'payment 1',
          paymentMethod: PaymentMethodEnum.PIX,
          status: StatusEnum.PAID,
        } as Payment,
        {
          id: '2',
          cpf: '98765432100',
          amount: 50.0,
          description: 'payment 2',
          paymentMethod: PaymentMethodEnum.CREDIT_CARD,
          status: StatusEnum.PENDING,
        } as Payment,
      ];

      (repository.findAll as jest.Mock).mockResolvedValue(payments);

      const result = await service.findAll();

      expect(repository.findAll).toHaveBeenCalledTimes(1);
      expect(repository.findAll).toHaveBeenCalledWith(undefined);
      expect(result).toEqual(payments);
    });

    it('should return filtered payments by cpf', async () => {
      const cpf = '12345678900';
      const filteredPayments: Payment[] = [
        {
          id: '1',
          cpf,
          amount: 10.5,
          description: 'payment 1',
          paymentMethod: PaymentMethodEnum.PIX,
          status: StatusEnum.PAID,
        } as Payment,
      ];

      (repository.findAll as jest.Mock).mockResolvedValue(filteredPayments);

      const result = await service.findAll({ cpf });

      expect(repository.findAll).toHaveBeenCalledTimes(1);
      expect(repository.findAll).toHaveBeenCalledWith({ cpf });
      expect(result).toEqual(filteredPayments);
    });

    it('should return filtered payments by payment method', async () => {
      const paymentMethod = PaymentMethodEnum.PIX;
      const filteredPayments: Payment[] = [
        {
          id: '1',
          cpf: '12345678900',
          amount: 10.5,
          description: 'pix payment',
          paymentMethod,
          status: StatusEnum.PAID,
        } as Payment,
      ];

      (repository.findAll as jest.Mock).mockResolvedValue(filteredPayments);

      const result = await service.findAll({ paymentMethod });

      expect(repository.findAll).toHaveBeenCalledTimes(1);
      expect(repository.findAll).toHaveBeenCalledWith({ paymentMethod });
      expect(result).toEqual(filteredPayments);
    });

    it('should return filtered payments by cpf and payment method', async () => {
      const filters = {
        cpf: '12345678900',
        paymentMethod: PaymentMethodEnum.PIX,
      };
      const filteredPayments: Payment[] = [];

      (repository.findAll as jest.Mock).mockResolvedValue(filteredPayments);

      const result = await service.findAll(filters);

      expect(repository.findAll).toHaveBeenCalledTimes(1);
      expect(repository.findAll).toHaveBeenCalledWith(filters);
      expect(result).toEqual(filteredPayments);
    });
  });

  describe('findOne', () => {
    it('should return payment when found by string id', async () => {
      const payment: Payment = {
        id: '1',
        cpf: '12345678900',
        amount: 10.5,
        description: 'payment',
        paymentMethod: PaymentMethodEnum.PIX,
        status: StatusEnum.PAID,
      } as Payment;

      (repository.findOne as jest.Mock).mockResolvedValue(payment);

      const result = await service.findOne('1');

      expect(repository.findOne).toHaveBeenCalledTimes(1);
      expect(repository.findOne).toHaveBeenCalledWith('1');
      expect(result).toEqual(payment);
    });

    it('should return payment when found by number id', async () => {
      const payment: Payment = {
        id: '123',
        cpf: '12345678900',
        amount: 10.5,
        description: 'payment',
        paymentMethod: PaymentMethodEnum.PIX,
        status: StatusEnum.PAID,
      } as Payment;

      (repository.findOne as jest.Mock).mockResolvedValue(payment);

      const result = await service.findOne(123);

      expect(repository.findOne).toHaveBeenCalledTimes(1);
      expect(repository.findOne).toHaveBeenCalledWith('123');
      expect(result).toEqual(payment);
    });

    it('should throw NotFoundException when payment not found', async () => {
      (repository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findOne('non-existent')).rejects.toThrow(
        'Pagamento non-existent não encontrado.',
      );

      expect(repository.findOne).toHaveBeenCalledTimes(2);
      expect(repository.findOne).toHaveBeenCalledWith('non-existent');
    });
  });

  describe('update', () => {
    it('should update payment when it exists', async () => {
      const existingPayment: Payment = {
        id: '1',
        cpf: '12345678900',
        amount: 10.5,
        description: 'payment',
        paymentMethod: PaymentMethodEnum.PIX,
        status: StatusEnum.PENDING,
      } as Payment;

      const updateDto: UpdatePaymentDto = {
        status: StatusEnum.PAID,
      };

      const updatedPayment: Payment = {
        ...existingPayment,
        status: StatusEnum.PAID,
      };

      (repository.findOne as jest.Mock).mockResolvedValue(existingPayment);
      (repository.update as jest.Mock).mockResolvedValue(updatedPayment);

      const result = await service.update('1', updateDto);

      expect(repository.findOne).toHaveBeenCalledTimes(1);
      expect(repository.findOne).toHaveBeenCalledWith('1');
      expect(repository.update).toHaveBeenCalledTimes(1);
      expect(repository.update).toHaveBeenCalledWith('1', updateDto);
      expect(result).toEqual(updatedPayment);
    });

    it('should update payment with number id', async () => {
      const existingPayment: Payment = {
        id: '123',
        cpf: '12345678900',
        amount: 10.5,
        description: 'payment',
        paymentMethod: PaymentMethodEnum.PIX,
        status: StatusEnum.PENDING,
      } as Payment;

      const updateDto: UpdatePaymentDto = {
        description: 'updated description',
      };

      const updatedPayment: Payment = {
        ...existingPayment,
        description: 'updated description',
      };

      (repository.findOne as jest.Mock).mockResolvedValue(existingPayment);
      (repository.update as jest.Mock).mockResolvedValue(updatedPayment);

      const result = await service.update(123, updateDto);

      expect(repository.findOne).toHaveBeenCalledWith('123');
      expect(repository.update).toHaveBeenCalledWith('123', updateDto);
      expect(result).toEqual(updatedPayment);
    });

    it('should throw NotFoundException when payment not found', async () => {
      const updateDto: UpdatePaymentDto = {
        status: StatusEnum.PAID,
      };

      (repository.findOne as jest.Mock).mockResolvedValue(null);

      await expect(service.update('999', updateDto)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.update('999', updateDto)).rejects.toThrow(
        'Pagamento 999 não encontrado.',
      );

      expect(repository.findOne).toHaveBeenCalledTimes(2);
      expect(repository.update).not.toHaveBeenCalled();
    });
  });

  describe('handleMercadoPagoWebhook', () => {
    it('should update payment to PAID when MP status is approved', async () => {
      const webhookBody = new WebhookMercadoPagoDto();
      webhookBody.reference_id = 'mp-123';
      webhookBody.status = MercadoPagoStatusEnum.APPROVED;

      const payment: Payment = {
        id: 'mp-123',
        cpf: '12345678900',
        amount: 50.0,
        description: 'credit card payment',
        paymentMethod: PaymentMethodEnum.CREDIT_CARD,
        status: StatusEnum.PENDING,
      } as Payment;

      const updatedPayment = {
        ...payment,
        status: StatusEnum.PAID,
      };

      (repository.findOne as jest.Mock).mockResolvedValue(payment);
      (repository.update as jest.Mock).mockResolvedValue(updatedPayment);

      const result = await service.handleMercadoPagoWebhook(webhookBody);

      expect(repository.findOne).toHaveBeenCalledWith('mp-123');
      expect(repository.update).toHaveBeenCalledWith('mp-123', {
        status: StatusEnum.PAID,
      });
      expect(result).toEqual(updatedPayment);
    });

    it('should update payment to PENDING when MP status is pending', async () => {
      const webhookBody = new WebhookMercadoPagoDto();
      webhookBody.reference_id = 'mp-456';
      webhookBody.status = MercadoPagoStatusEnum.PENDING;

      const payment: Payment = {
        id: 'payment-2',
        cpf: '98765432100',
        amount: 100.0,
        description: 'payment',
        paymentMethod: PaymentMethodEnum.CREDIT_CARD,
        status: StatusEnum.PENDING,
      } as Payment;

      const updatedPayment = {
        ...payment,
        status: StatusEnum.PENDING,
      };

      (repository.findOne as jest.Mock).mockResolvedValue(payment);
      (repository.update as jest.Mock).mockResolvedValue(updatedPayment);

      const result = await service.handleMercadoPagoWebhook(webhookBody);

      expect(repository.update).toHaveBeenCalledWith('payment-2', {
        status: StatusEnum.PENDING,
      });
      expect(result).toEqual(updatedPayment);
    });

    it('should update payment to PENDING when MP status is in_process', async () => {
      const webhookBody = new WebhookMercadoPagoDto();
      webhookBody.reference_id = 'mp-789';
      webhookBody.status = MercadoPagoStatusEnum.IN_PROCESS;

      const payment: Payment = {
        id: 'payment-3',
        cpf: '11122233344',
        amount: 75.0,
        description: 'payment',
        paymentMethod: PaymentMethodEnum.CREDIT_CARD,
        status: StatusEnum.PENDING,
      } as Payment;

      (repository.findOne as jest.Mock).mockResolvedValue(payment);
      (repository.update as jest.Mock).mockResolvedValue({
        ...payment,
        status: StatusEnum.PENDING,
      });

      await service.handleMercadoPagoWebhook(webhookBody);

      expect(repository.update).toHaveBeenCalledWith('payment-3', {
        status: StatusEnum.PENDING,
      });
    });

    it('should update payment to FAIL for rejected status', async () => {
      const webhookBody = new WebhookMercadoPagoDto();
      webhookBody.reference_id = 'mp-999';
      webhookBody.status = MercadoPagoStatusEnum.REJECTED;

      const payment: Payment = {
        id: 'payment-4',
        cpf: '55566677788',
        amount: 25.0,
        description: 'payment',
        paymentMethod: PaymentMethodEnum.CREDIT_CARD,
        status: StatusEnum.PENDING,
      } as Payment;

      (repository.findOne as jest.Mock).mockResolvedValue(payment);
      (repository.update as jest.Mock).mockResolvedValue({
        ...payment,
        status: StatusEnum.FAIL,
      });

      await service.handleMercadoPagoWebhook(webhookBody);

      expect(repository.update).toHaveBeenCalledWith('payment-4', {
        status: StatusEnum.FAIL,
      });
    });

    it('should return null when payment not found', async () => {
      const webhookBody = new WebhookMercadoPagoDto();
      webhookBody.reference_id = 'mp-invalid';
      webhookBody.status = MercadoPagoStatusEnum.APPROVED;

      (repository.findOne as jest.Mock).mockResolvedValue(null);

      await service.handleMercadoPagoWebhook(webhookBody);

      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should return null when no payment id in webhook', async () => {
      const webhookBody = new WebhookMercadoPagoDto();
      webhookBody.status = MercadoPagoStatusEnum.APPROVED;

      const result = await service.handleMercadoPagoWebhook(webhookBody);

      expect(result).toBeNull();
      expect(repository.findOne).not.toHaveBeenCalled();
      expect(repository.update).not.toHaveBeenCalled();
    });
  });
});
