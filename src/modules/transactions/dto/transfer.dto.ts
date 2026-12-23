import { IsInt, IsPositive, IsUUID } from 'class-validator';
export class TransferDto {
  @IsUUID()
  fromAccountId: string;
  @IsUUID ()
  toAccountId: string;
  @IsInt()
  @IsPositive()
  amount: number;
}
