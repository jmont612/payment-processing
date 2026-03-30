import { IsNotEmpty, IsNumber, IsUUID, IsEnum, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Currency } from '../../entities/payment.entity';

export class CreatePaymentDto {
  @ApiProperty({ example: '0b5a5c1f-7d2f-4f6a-9d8c-9f6b0f3d3b11' })
  @IsNotEmpty()
  @IsUUID()
  payment_id: string;

  @ApiProperty({ example: 100.5 })
  @IsNotEmpty()
  @IsNumber()
  @Min(0.01)
  amount: number;

  @ApiProperty({ enum: Currency, example: Currency.PEN })
  @IsNotEmpty()
  @IsEnum(Currency)
  currency: Currency;

  @ApiProperty({ example: 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33' })
  @IsNotEmpty()
  @IsUUID()
  clientId: string;

  @ApiProperty({ example: 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44' })
  @IsNotEmpty()
  @IsUUID()
  merchantId: string;
}
