import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Currency, Payment, PaymentState } from '../entities/payment.entity';
import { Client } from '../entities/client.entity';
import { Merchant } from '../entities/merchant.entity';

const isPostgresUniqueViolation = (
  error: unknown,
): error is { code: string } => {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as Record<string, unknown>).code === 'string'
  );
};

@Injectable()
export class PaymentService {
  constructor(
    @InjectRepository(Payment)
    private paymentRepository: Repository<Payment>,
    private dataSource: DataSource,
  ) {}

  async processPayment(paymentData: {
    payment_id: string;
    amount: number;
    clientId: string;
    merchantId: string;
    currency: Currency;
  }) {
    const existingPayment = await this.paymentRepository.findOne({
      where: { payment_id: paymentData.payment_id },
    });

    if (existingPayment) {
      throw new ConflictException({
        message: 'Pago rechazado: payment_id ya existe',
        previous_state: existingPayment.state,
        payment_id: existingPayment.payment_id,
      });
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const clientInTx = await queryRunner.manager.findOne(Client, {
        where: { client_id: paymentData.clientId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!clientInTx) {
        throw new NotFoundException('Cliente no encontrado en la transacción');
      }

      const clientAmount = Number(clientInTx.amount);
      const paymentAmount = Number(paymentData.amount);

      if (clientAmount < paymentAmount) {
        throw new BadRequestException(
          'Saldo insuficiente (validado en transacción)',
        );
      }

      clientInTx.amount = clientAmount - paymentAmount;
      await queryRunner.manager.save(clientInTx);

      const merchant = await queryRunner.manager.findOne(Merchant, {
        where: { merchant_id: paymentData.merchantId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!merchant) {
        throw new NotFoundException('Comercio no encontrado');
      }

      merchant.amount = Number(merchant.amount) + paymentAmount;
      await queryRunner.manager.save(merchant);

      const newPayment = queryRunner.manager.create(Payment, {
        payment_id: paymentData.payment_id,
        amount: paymentData.amount,
        currency: paymentData.currency,
        clientId: paymentData.clientId,
        merchantId: paymentData.merchantId,
        state: PaymentState.FINISHED,
      });
      const savedPayment = await queryRunner.manager.save(newPayment);

      await queryRunner.commitTransaction();

      return {
        idempotent: false,
        message: 'Pago procesado exitosamente (Transacción Segura)',
        payment: savedPayment,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();

      if (isPostgresUniqueViolation(error)) {
        const code = (error as Record<string, unknown>).code;
        if (code === '23505') {
          throw new ConflictException({
            message: 'Pago rechazado: payment_id ya existe',
            payment_id: paymentData.payment_id,
          });
        }
      }

      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
