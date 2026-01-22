import { Injectable, NotFoundException } from '@nestjs/common';
import { Payment } from './entities/payment.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { PaymentRepository } from './payment.repository';
import { PaymentMethodEnum } from './enums/payment-method.enum';
import { StatusEnum } from './enums/status.enum';

@Injectable()
export class PaymentService {
  constructor(private readonly repository: PaymentRepository) {}

  async create(createPaymentDto: CreatePaymentDto) {
    // Business rule: if paymentMethod is PIX, persist with status PENDING
    if (createPaymentDto.paymentMethod === PaymentMethodEnum.PIX) {
      createPaymentDto.status = StatusEnum.PENDING;
      return this.repository.create(createPaymentDto);
    }

    // For other payment methods, just create (external integrations not implemented)
    return this.repository.create(createPaymentDto);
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
}
