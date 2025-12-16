import { Injectable, NotFoundException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { Wallet } from './entities/wallet.entity';
import { Transaction, TransactionType } from './entities/transaction.entity';
import { CreateWalletDto, FundWalletDto, TransferDto } from './dto';
import { InsufficientBalanceException } from './exceptions/insufficient-balance.exception';

@Injectable()
export class WalletService {
  private readonly wallets = new Map<string, Wallet>();
  private readonly transactions = new Map<string, Transaction>();
  private readonly idempotencyKeys = new Map<string, { result: any; createdAt: Date }>();

  createWallet(createWalletDto: CreateWalletDto): Wallet {
    const now = new Date();
    const wallet: Wallet = {
      id: uuidv4(),
      currency: createWalletDto.currency || 'USD',
      balance: 0,
      createdAt: now,
      updatedAt: now,
    };
    this.wallets.set(wallet.id, wallet);
    return wallet;
  }

  findAll(): Wallet[] {
    return Array.from(this.wallets.values());
  }

  findOne(id: string): Wallet {
    const wallet = this.wallets.get(id);
    if (!wallet) {
      throw new NotFoundException(`Wallet with ID ${id} not found`);
    }
    return wallet;
  }

  getWalletWithTransactions(id: string): { wallet: Wallet; transactions: Transaction[] } {
    const wallet = this.findOne(id);
    const walletTransactions = this.getTransactionHistory(id);
    return { wallet, transactions: walletTransactions };
  }

  fundWallet(id: string, fundWalletDto: FundWalletDto): { wallet: Wallet; transaction: Transaction } {
    const { amount, idempotencyKey } = fundWalletDto;

    // Check idempotency
    if (idempotencyKey) {
      const cached = this.idempotencyKeys.get(idempotencyKey);
      if (cached) {
        return cached.result;
      }
    }

    const wallet = this.findOne(id);
    wallet.balance += amount;
    wallet.updatedAt = new Date();

    const transaction = this.createTransaction({
      type: 'FUND',
      amount,
      walletId: id,
      idempotencyKey,
    });

    const result = { wallet, transaction };

    // Store idempotency result
    if (idempotencyKey) {
      this.idempotencyKeys.set(idempotencyKey, { result, createdAt: new Date() });
    }

    return result;
  }

  transfer(transferDto: TransferDto): {
    fromWallet: Wallet;
    toWallet: Wallet;
    transactions: Transaction[];
  } {
    const { fromWalletId, toWalletId, amount, idempotencyKey } = transferDto;

    // Check idempotency
    if (idempotencyKey) {
      const cached = this.idempotencyKeys.get(idempotencyKey);
      if (cached) {
        return cached.result;
      }
    }

    // Validate wallets exist
    const fromWallet = this.findOne(fromWalletId);
    const toWallet = this.findOne(toWalletId);

    // Validate sufficient balance
    if (fromWallet.balance < amount) {
      throw new InsufficientBalanceException(fromWalletId, amount, fromWallet.balance);
    }

    // Perform transfer
    fromWallet.balance -= amount;
    fromWallet.updatedAt = new Date();

    toWallet.balance += amount;
    toWallet.updatedAt = new Date();

    // Create transactions
    const outTransaction = this.createTransaction({
      type: 'TRANSFER_OUT',
      amount,
      walletId: fromWalletId,
      relatedWalletId: toWalletId,
      idempotencyKey,
    });

    const inTransaction = this.createTransaction({
      type: 'TRANSFER_IN',
      amount,
      walletId: toWalletId,
      relatedWalletId: fromWalletId,
      idempotencyKey,
    });

    const result = {
      fromWallet,
      toWallet,
      transactions: [outTransaction, inTransaction],
    };

    // Store idempotency result
    if (idempotencyKey) {
      this.idempotencyKeys.set(idempotencyKey, { result, createdAt: new Date() });
    }

    return result;
  }

  getTransactionHistory(walletId: string): Transaction[] {
    // Validate wallet exists
    this.findOne(walletId);

    return Array.from(this.transactions.values())
      .filter((t) => t.walletId === walletId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  private createTransaction(data: {
    type: TransactionType;
    amount: number;
    walletId: string;
    relatedWalletId?: string;
    idempotencyKey?: string;
  }): Transaction {
    const transaction: Transaction = {
      id: uuidv4(),
      type: data.type,
      amount: data.amount,
      walletId: data.walletId,
      relatedWalletId: data.relatedWalletId,
      idempotencyKey: data.idempotencyKey,
      createdAt: new Date(),
    };
    this.transactions.set(transaction.id, transaction);
    return transaction;
  }
}
