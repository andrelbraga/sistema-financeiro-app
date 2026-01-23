import { Injectable, NotFoundException } from '@nestjs/common';
import { Payment } from './entities/payment.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { PaymentRepository } from './payment.repository';
import { MercadoPagoIntegration } from '../integrations/mercadopago/mercado-pago.integration';
import { PaymentMethodEnum } from './enums/payment-method.enum';
import { StatusEnum } from './enums/status.enum';

@Injectable()
export class PaymentService {
  constructor(
    private readonly repository: PaymentRepository,
    private readonly mercadoPago: MercadoPagoIntegration,
  ) {}

  async create(createPaymentDto: CreatePaymentDto) {
    if (createPaymentDto.paymentMethod === PaymentMethodEnum.PIX) {
      createPaymentDto.status = StatusEnum.PENDING;
      return this.repository.create(createPaymentDto);
    }

    if (createPaymentDto.paymentMethod === PaymentMethodEnum.CREDIT_CARD) {
      createPaymentDto.status = StatusEnum.PENDING;
      const payment = await this.repository.create(createPaymentDto);
      const preference = await this.mercadoPago.createPreference(payment as Payment);
      return { payment, preference };
    }

    throw new Error('Metodo de pagamento não suportado.');
  }

  findAll(filters?: {
    cpf?: string;
    paymentMethod?: string;
  }): Promise<Payment[]> {
    return this.repository.findAll(filters);
  }

  async findOne(id: number | string) {
    const payment = await this.repository.findOne(String(id));
    if (!payment)
      throw new NotFoundException(`Pagamento ${id} não encontrado.`);
    return payment;
  }

  async update(id: number | string, updatePaymentDto: UpdatePaymentDto) {
    const existing = await this.repository.findOne(String(id));
    if (!existing)
      throw new NotFoundException(`Pagamento ${id} não encontrado.`);
    return this.repository.update(String(id), updatePaymentDto);
  }

  async handleMercadoPagoWebhook(body: any) {
    const mpPaymentId = body?.id || body?.data?.id || body?.['data.id'] || body?.payment_id;

    let payment = null as any;

    if (mpPaymentId) {
      const info = await this.mercadoPago.getPaymentInfo(String(mpPaymentId));
      const externalRef = info?.external_reference || info?.externalReference;
      if (externalRef) {
        payment = await this.repository.findOne(String(externalRef));
      }
    }

    if (!payment) {
      return null;
    }

    // determine new status from MP info if available
    let newStatus = StatusEnum.FAIL;
    let mpStatus = body?.status || undefined;
    if (!mpStatus && mpPaymentId) {
      const info = await this.mercadoPago.getPaymentInfo(String(mpPaymentId));
      mpStatus = info?.status;
    }

    if (mpStatus) {
      const s = String(mpStatus).toLowerCase();
      if (s === 'approved') newStatus = StatusEnum.PAID;
      else if (s === 'pending' || s === 'in_process') newStatus = StatusEnum.PENDING;
      else newStatus = StatusEnum.FAIL;
    }

    return this.repository.update(String(payment.id), { status: newStatus } as any);
  }
}
