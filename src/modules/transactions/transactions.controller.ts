import { Body, Controller, Headers, Post } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { DepositDto } from './dto/deposit.dto';
import { WithdrawDto } from './dto/withdraw.dto';

@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post('deposit')
  deposit(
    @Body() dto: DepositDto,
    @Headers('idempotency-key') idempotencyKey: string,
  ) {
    return this.transactionsService.deposit(dto, idempotencyKey);
  }

  @Post('withdraw')
  withdraw(
    @Body() dto: WithdrawDto,
    @Headers('idempotency-key') idempotencyKey: string,
  ){
    return this.transactionsService.withdraw(dto, idempotencyKey);
  }
}