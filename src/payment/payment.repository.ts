/* eslint-disable @typescript-eslint/require-await */
import {
  Injectable,
  Logger,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryFailedError } from 'typeorm';
import { Payment } from './entities/payment.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';

@Injectable()
export class PaymentRepository {
  private readonly logger = new Logger(PaymentRepository.name);

  constructor(
    @InjectRepository(Payment)
    private readonly repo: Repository<Payment>,
  ) {}

  async create(createDto: CreatePaymentDto) {
    const entity = this.repo.create(createDto as Partial<Payment>);
    try {
      return await this.repo.save(entity);
    } catch (err) {
      if (err instanceof QueryFailedError) {
        const code = err.driverError?.code ?? err?.code;
        if (code === '23505') {
          throw new ConflictException('Recurso já existe.');
        }
      }
      this.logger.error('DB save error', err);
      throw new InternalServerErrorException('Erro ao criar pagamento.');
    }
  }

  async findAll(filters?: { cpf?: string; paymentMethod?: string }) {
    try {
      const qb = this.repo.createQueryBuilder('p');
      if (filters?.cpf) {
        qb.andWhere('p.cpf = :cpf', { cpf: filters.cpf });
      }
      if (filters?.paymentMethod) {
        qb.andWhere('p.paymentMethod = :paymentMethod', {
          paymentMethod: filters.paymentMethod,
        });
      }
      return qb.getMany();
    } catch (err) {
      this.logger.error('DB findAll error', err);
      throw new InternalServerErrorException('Erro ao buscar pagamentos.');
    }
  }

  async findOne(id: string) {
    try {
      return this.repo.findOne({ where: { id } });
    } catch (err) {
      this.logger.error(`DB findOne error id=${id}`, err);
      throw new InternalServerErrorException('Erro ao buscar pagamento.');
    }
  }

  async update(id: string, updateDto: UpdatePaymentDto) {
    try {
      await this.repo.update(id, updateDto as Partial<Payment>);
      return this.findOne(id);
    } catch (err) {
      if (err instanceof QueryFailedError) {
        const code = err.driverError?.code ?? err?.code;
        if (code === '23505') {
          throw new ConflictException('Conflito ao atualizar o pagamento.');
        }
      }
      this.logger.error(`DB update error id=${id}`, err);
      throw new InternalServerErrorException('Erro ao atualizar pagamento.');
    }
  }
}
