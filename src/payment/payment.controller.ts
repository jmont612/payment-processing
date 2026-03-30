import {
  Controller,
  Post,
  UseGuards,
  Request,
  Body,
  HttpException,
  InternalServerErrorException,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PaymentService } from './payment.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import type { Request as ExpressRequest } from 'express';

type AuthenticatedRequest = ExpressRequest & {
  user: {
    userId: string;
    email?: string;
  };
};

@ApiTags('payment')
@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  @ApiBearerAuth()
  @ApiBody({ type: CreatePaymentDto })
  @ApiOkResponse({
    schema: {
      example: {
        status: 'Éxito',
        message: 'Pago procesado exitosamente (Transacción Segura)',
        idempotent: false,
        data: {
          id: '1a6a8e6d-83b7-4b7d-9f92-6d3b9d1f1d11',
          payment_id: '0b5a5c1f-7d2f-4f6a-9d8c-9f6b0f3d3b11',
          amount: '100.50',
          currency: 'PEN',
          state: 'FINISHED',
          clientId: 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33',
          merchantId: 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    schema: {
      example: {
        status: 'Fallo',
        message: 'Saldo insuficiente (validado en transacción)',
        error: 'BadRequestException',
      },
    },
  })
  @ApiConflictResponse({
    schema: {
      example: {
        status: 'Fallo',
        message: 'Pago rechazado: payment_id ya existe',
        error: 'ConflictException',
      },
    },
  })
  @ApiNotFoundResponse({
    schema: {
      example: {
        status: 'Fallo',
        message: 'Cliente no encontrado en la transacción',
        error: 'NotFoundException',
      },
    },
  })
  @ApiUnauthorizedResponse({
    schema: {
      example: {
        statusCode: 401,
        message: 'Unauthorized',
      },
    },
  })
  async createPayment(
    @Request() req: AuthenticatedRequest,
    @Body() createPaymentDto: CreatePaymentDto,
  ) {
    try {
      const result = await this.paymentService.processPayment({
        ...createPaymentDto,
      });

      return {
        status: 'Éxito',
        message: result.message,
        idempotent: result.idempotent,
        data: result.payment,
      };
    } catch (error: unknown) {
      if (error instanceof HttpException) {
        const response = error.getResponse();
        const message =
          typeof response === 'string'
            ? response
            : typeof response === 'object' &&
                response !== null &&
                'message' in response
              ? (response as { message: unknown }).message
              : error.message;

        throw new HttpException(
          {
            status: 'Fallo',
            message,
            error: error.name,
          },
          error.getStatus(),
        );
      }

      const errorMessage =
        error instanceof Error ? error.message : 'Error desconocido';

      throw new InternalServerErrorException({
        status: 'Fallo',
        message: 'Error interno de red o base de datos',
        error: errorMessage,
      });
    }
  }
}
