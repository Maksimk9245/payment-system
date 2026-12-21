import { IsInt, IsPositive, IsUUID } from 'class-validator'
export class WithdrawDto {
  @IsUUID()
  accountId: string
  @IsInt()
  @IsPositive()
  amount: number;
}