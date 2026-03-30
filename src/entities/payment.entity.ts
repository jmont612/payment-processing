import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Client } from './client.entity';
import { Merchant } from './merchant.entity';

export enum Currency {
  PEN = 'PEN',
  USD = 'USD',
}

export enum PaymentState {
  PENDING = 'PENDING',
  FINISHED = 'FINISHED',
}

@Entity('payment')
export class Payment {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column('uuid', { unique: true })
  payment_id: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column({
    type: 'enum',
    enum: Currency,
    default: Currency.PEN,
  })
  currency: Currency;

  @Column({
    type: 'enum',
    enum: PaymentState,
    default: PaymentState.PENDING,
  })
  state: PaymentState;

  @Column({ name: 'client_id' })
  clientId: string;

  @ManyToOne(() => Client, (client) => client.payments)
  @JoinColumn({ name: 'client_id' })
  client: Client;

  @Column({ name: 'merchant_id' })
  merchantId: string;

  @ManyToOne(() => Merchant, (merchant) => merchant.payments)
  @JoinColumn({ name: 'merchant_id' })
  merchant: Merchant;
}
