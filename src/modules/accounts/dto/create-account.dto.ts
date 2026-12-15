import { Currency } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsString } from 'class-validator';

export class CreateAccountDto {
  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsEnum(Currency)
  currency: Currency;
}
