import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { createHash } from 'crypto';
import { TransactionsService } from './transactions.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('TransactionsService', () => {
  let service: TransactionsService;

  const mockPrisma = {
    idempotencyKey: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
    jest.clearAllMocks();
  });

  it('should return cached response if Idempotency-Key exists with same payload', async () => {
    const dto = { accountId: 'acc-1', amount: '50' };
    const hash = createHash('sha256').update(JSON.stringify(dto)).digest('hex');
    const cached = { transactionId: 'tx-1', status: 'COMPLETED' };

    mockPrisma.idempotencyKey.findUnique.mockResolvedValue({
      key: 'key-1',
      requestHash: hash,
      responsePayload: cached,
    });

    const result = await service.deposit(dto as any, 'key-1');

    expect(result).toEqual(cached);
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  it('should throw ConflictException if Idempotency-Key is reused with different payload', async () => {
    const dto = { accountId: 'acc-1', amount: '100' };

    mockPrisma.idempotencyKey.findUnique.mockResolvedValue({
      key: 'key-1',
      requestHash: 'old-hash-from-another-request',
      responsePayload: { transactionId: 'tx-1' },
    });

    await expect(service.deposit(dto as any, 'key-1')).rejects.toThrow(
      ConflictException,
    );
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  it('should throw BadRequestException when transferring to the same account', async () => {
    const dto = { fromAccountId: 'acc-1', toAccountId: 'acc-1', amount: '50' };

    await expect(service.transfer(dto as any, 'key-2')).rejects.toThrow(
      BadRequestException,
    );
    expect(mockPrisma.idempotencyKey.findUnique).not.toHaveBeenCalled();
  });
});