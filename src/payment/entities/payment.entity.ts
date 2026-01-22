import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { PaymentMethodEnum } from '@/payment/enums/payment-method.enum';
import { StatusEnum } from '@/payment/enums/status.enum';

@Entity({ name: 'payments' })
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 11 })
  cpf: string;

  @Column()
  description: string;

  @Column('decimal', { precision: 10, scale: 2 })
  amount: number;

  @Column({
    type: 'enum',
    enum: PaymentMethodEnum,
  })
  paymentMethod: PaymentMethodEnum;

  @Column({
    type: 'enum',
    enum: StatusEnum,
    default: StatusEnum.PENDING,
  })
  status: StatusEnum;
}
