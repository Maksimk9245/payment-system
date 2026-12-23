import { Injectable, NotFoundException } from '@nestjs/common';
import { AccountStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAccountDto } from './dto/create-account.dto';
import { GetLedgerDto } from './dto/get-ledger.dto';

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateAccountDto) {
    return this.prisma.account.create({
      data: {
        userId: dto.userId,
        currency: dto.currency,
        balance: 0,
        status: AccountStatus.ACTIVE,
      },
    });
  }

  async findOne(id: string) {
    const account = await this.prisma.account.findUnique({
      where: { id },
    });

    if (!account) {
      throw new NotFoundException(`Account ${id} not found`);
    }

    return account;
  }
  async getLedger(accountId: string, query: GetLedgerDto) {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const [entries, total] = await Promise.all([
      this.prisma.ledgerEntry.findMany({
        where: { accountId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          transaction: true,
        },
      }),
      this.prisma.ledgerEntry.count({
        where: { accountId },
      }),
    ]);

    return {
      accountId: account.id,
      currency: account.currency,
      balance: account.balance.toString(),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      items: entries.map((entry) => ({
        id: entry.id,
        transactionId: entry.transactionId,
        type: entry.transaction.type,
        status: entry.transaction.status,
        amount: entry.amount.toString(),
        createdAt: entry.createdAt,
      })),
    };
  }
}
