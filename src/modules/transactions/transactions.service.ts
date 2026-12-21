import { BadRequestException, ConflictException, Injectable, NotFoundException, } from '@nestjs/common';
import { createHash } from 'crypto';
import { AccountStatus, TransactionStatus, TransactionType, } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { DepositDto } from './dto/deposit.dto';
import { WithdrawDto } from './dto/withdraw.dto';
import { TransferDto } from './dto/transfer.dto';

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  async deposit(dto: DepositDto, idempotencyKey: string) {
    if (!idempotencyKey) {
      throw new BadRequestException('Idempotency-Key header is required');
    }

    const requestHash = createHash('sha256')
      .update(JSON.stringify(dto))
      .digest('hex');

    const existingKey = await this.prisma.idempotencyKey.findUnique({
      where: { key: idempotencyKey },
    });

    if (existingKey) {
      if (existingKey.requestHash !== requestHash) {
        throw new ConflictException(
          'Idempotency-Key was already used with different request payload',
        );
      }
      return existingKey.responsePayload;
    }

    const amount = BigInt(dto.amount);

    return this.prisma.$transaction(async (tx) => {
      const account = await tx.account.findUnique({
        where: { id: dto.accountId },
      });

      if (!account) {
        throw new NotFoundException('Account not found');
      }

      if (account.status !== AccountStatus.ACTIVE) {
        throw new BadRequestException('Account is not active');
      }

      const transaction = await tx.transaction.create({
        data: {
          type: TransactionType.DEPOSIT,
          status: TransactionStatus.COMPLETED,
          amount,
          currency: account.currency,
        },
      });

      await tx.ledgerEntry.create({
        data: {
          transactionId: transaction.id,
          accountId: account.id,
          amount,
        },
      });

      const updatedAccount = await tx.account.update({
        where: { id: account.id },
        data: {
          balance: { increment: amount },
        },
      });

      const responsePayload = {
        transactionId: transaction.id,
        accountId: updatedAccount.id,
        currency: updatedAccount.currency,
        amount: amount.toString(),
        newBalance: updatedAccount.balance.toString(),
        status: transaction.status,
      };

      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      await tx.idempotencyKey.create({
        data: {
          key: idempotencyKey,
          requestHash,
          responsePayload,
          status: 'COMPLETED',
          expiresAt,
        },
      });

      return responsePayload;
    });
  }
  async withdraw(dto: WithdrawDto, idempotencyKey: string) {
    if (!idempotencyKey) {
      throw new BadRequestException('Idempotency-Key header is required');
    }

    const requestHash = createHash('sha256')
      .update(JSON.stringify(dto))
      .digest('hex');

    const existingKey = await this.prisma.idempotencyKey.findUnique({
      where: { key: idempotencyKey },
    });

    if (existingKey) {
      if (existingKey.requestHash !== requestHash) {
        throw new ConflictException(
          'Idempotency-Key was already used with different request payload',
        );
      }
      return existingKey.responsePayload;
    }

    const amount = BigInt(dto.amount);

    return this.prisma.$transaction(async (tx) => {
      const account = await tx.account.findUnique({
        where: { id: dto.accountId },
      });

      if (!account) {
        throw new NotFoundException('Account not found');
      }

      if (account.status !== AccountStatus.ACTIVE) {
        throw new BadRequestException('Account is not active');
      }

      const updatedAccountCount = await tx.account.updateMany({
        where: {
          id: account.id,
          balance: { gte: amount },
        },
        data: {
          balance: { decrement: amount },
        },
      });

      if (updatedAccountCount.count === 0) {
        throw new BadRequestException('Insufficient funds');
      }

      const updatedAccount = await tx.account.findUniqueOrThrow({
        where: { id: account.id },
      });

      const transaction = await tx.transaction.create({
        data: {
          type: TransactionType.WITHDRAWAL,
          status: TransactionStatus.COMPLETED,
          amount,
          currency: account.currency,
        },
      });

      await tx.ledgerEntry.create({
        data: {
          transactionId: transaction.id,
          accountId: account.id,
          amount: -amount,
        },
      });

      const responsePayload = {
        transactionId: transaction.id,
        accountId: updatedAccount.id,
        currency: updatedAccount.currency,
        amount: amount.toString(),
        newBalance: updatedAccount.balance.toString(),
        status: transaction.status,
      };

      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      await tx.idempotencyKey.create({
        data: {
          key: idempotencyKey,
          requestHash,
          responsePayload,
          status: 'COMPLETED',
          expiresAt,
        },
      });

      return responsePayload;
    });
  }
async transfer(dto: TransferDto, idempotencyKey: string) {
  if (!idempotencyKey) {
    throw new BadRequestException('Idempotency-Key header is required');
  }

  if (dto.fromAccountId === dto.toAccountId) {
    throw new BadRequestException('Cannot transfer to the same account');
  }

  const requestHash = createHash('sha256')
    .update(JSON.stringify(dto))
    .digest('hex');

  const existingKey = await this.prisma.idempotencyKey.findUnique({
    where: { key: idempotencyKey },
  });

  if (existingKey) {
    if (existingKey.requestHash !== requestHash) {
      throw new ConflictException(
        'Idempotency-Key was already used with different request payload',
      );
    }
    return existingKey.responsePayload;
  }

  const amount = BigInt(dto.amount);

  return this.prisma.$transaction(async (tx) => {
    const fromAccount = await tx.account.findUnique({
      where: { id: dto.fromAccountId },
    });
    if (!fromAccount) {
      throw new NotFoundException('Source account not found');
    }
    if (fromAccount.status !== AccountStatus.ACTIVE) {
      throw new BadRequestException('Source account is not active');
    }

    const toAccount = await tx.account.findUnique({
      where: { id: dto.toAccountId },
    });
    if (!toAccount) {
      throw new NotFoundException('Destination account not found');
    }
    if (toAccount.status !== AccountStatus.ACTIVE) {
      throw new BadRequestException('Destination account is not active');
    }

    if (fromAccount.currency !== toAccount.currency) {
      throw new BadRequestException('Currency mismatch');
    }

    const updatedFromCount = await tx.account.updateMany({
      where: {
        id: fromAccount.id,
        status: AccountStatus.ACTIVE,
        balance: { gte: amount },
      },
      data: {
        balance: { decrement: amount },
      },
    });

    if (updatedFromCount.count === 0) {
      throw new BadRequestException('Insufficient funds');
    }

    const updatedFromAccount = await tx.account.findUniqueOrThrow({
      where: { id: fromAccount.id },
    });

    const updatedToAccount = await tx.account.update({
      where: { id: toAccount.id },
      data: {
        balance: { increment: amount },
      },
    });

    const transaction = await tx.transaction.create({
      data: {
        type: TransactionType.TRANSFER,
        status: TransactionStatus.COMPLETED,
        amount,
        currency: fromAccount.currency,
      },
    });

    await tx.ledgerEntry.createMany({
      data: [
        {
          transactionId: transaction.id,
          accountId: fromAccount.id,
          amount: -amount,
        },
        {
          transactionId: transaction.id,
          accountId: toAccount.id,
          amount,
        },
      ],
    });

    const responsePayload = {
      transactionId: transaction.id,
      fromAccountId: updatedFromAccount.id,
      toAccountId: updatedToAccount.id,
      currency: fromAccount.currency,
      amount: amount.toString(),
      fromNewBalance: updatedFromAccount.balance.toString(),
      toNewBalance: updatedToAccount.balance.toString(),
      status: transaction.status,
    };

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    await tx.idempotencyKey.create({
      data: {
        key: idempotencyKey,
        requestHash,
        responsePayload,
        status: 'COMPLETED',
        expiresAt,
      },
    });

    return responsePayload;
  });
}
}