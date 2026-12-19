import { IsInt, IsPositive, IsUUID } from 'class-validator';
export class DepositDto {
  @IsUUID ()
  accountId: string
  @IsInt()
  @IsPositive()
  amount: number
}