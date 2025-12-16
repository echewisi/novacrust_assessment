import { BadRequestException } from '@nestjs/common';

export class InsufficientBalanceException extends BadRequestException {
  constructor(walletId: string, requested: number, available: number) {
    super({
      statusCode: 400,
      error: 'Insufficient Balance',
      message: `Wallet ${walletId} has insufficient balance. Requested: ${requested}, Available: ${available}`,
    });
  }
}
