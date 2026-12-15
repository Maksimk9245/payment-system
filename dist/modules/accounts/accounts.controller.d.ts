import { AccountsService } from './accounts.service';
import { CreateAccountDto } from './dto/create-account.dto';
export declare class AccountsController {
    private readonly accountsService;
    constructor(accountsService: AccountsService);
    create(dto: CreateAccountDto): import("@prisma/client").Prisma.Prisma__AccountClient<{
        status: import("@prisma/client").$Enums.AccountStatus;
        userId: string;
        currency: import("@prisma/client").$Enums.Currency;
        id: string;
        balance: bigint;
        createdAt: Date;
        updatedAt: Date;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    findOne(id: string): Promise<{
        status: import("@prisma/client").$Enums.AccountStatus;
        userId: string;
        currency: import("@prisma/client").$Enums.Currency;
        id: string;
        balance: bigint;
        createdAt: Date;
        updatedAt: Date;
    }>;
}
