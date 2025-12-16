import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { InsufficientBalanceException } from './exceptions/insufficient-balance.exception';

describe('WalletService', () => {
  let service: WalletService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [WalletService],
    }).compile();

    service = module.get<WalletService>(WalletService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createWallet', () => {
    it('should create a wallet with default USD currency', () => {
      const wallet = service.createWallet({});
      expect(wallet).toBeDefined();
      expect(wallet.id).toBeDefined();
      expect(wallet.currency).toBe('USD');
      expect(wallet.balance).toBe(0);
      expect(wallet.createdAt).toBeInstanceOf(Date);
      expect(wallet.updatedAt).toBeInstanceOf(Date);
    });

    it('should create a wallet with specified currency', () => {
      const wallet = service.createWallet({ currency: 'USD' });
      expect(wallet.currency).toBe('USD');
    });
  });

  describe('findOne', () => {
    it('should return a wallet by id', () => {
      const created = service.createWallet({});
      const found = service.findOne(created.id);
      expect(found).toEqual(created);
    });

    it('should throw NotFoundException for non-existent wallet', () => {
      expect(() => service.findOne('non-existent-id')).toThrow(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('should return all wallets', () => {
      const wallet1 = service.createWallet({});
      const wallet2 = service.createWallet({});
      const all = service.findAll();
      expect(all).toHaveLength(2);
      expect(all).toContainEqual(wallet1);
      expect(all).toContainEqual(wallet2);
    });

    it('should return empty array when no wallets exist', () => {
      const all = service.findAll();
      expect(all).toHaveLength(0);
    });
  });

  describe('fundWallet', () => {
    it('should add funds to a wallet', () => {
      const wallet = service.createWallet({});
      const result = service.fundWallet(wallet.id, { amount: 100 });
      expect(result.wallet.balance).toBe(100);
      expect(result.transaction.type).toBe('FUND');
      expect(result.transaction.amount).toBe(100);
    });

    it('should add multiple funds correctly', () => {
      const wallet = service.createWallet({});
      service.fundWallet(wallet.id, { amount: 100 });
      service.fundWallet(wallet.id, { amount: 50 });
      const updated = service.findOne(wallet.id);
      expect(updated.balance).toBe(150);
    });

    it('should throw NotFoundException for non-existent wallet', () => {
      expect(() =>
        service.fundWallet('non-existent-id', { amount: 100 }),
      ).toThrow(NotFoundException);
    });

    it('should support idempotency', () => {
      const wallet = service.createWallet({});
      const result1 = service.fundWallet(wallet.id, {
        amount: 100,
        idempotencyKey: 'unique-key-1',
      });
      const result2 = service.fundWallet(wallet.id, {
        amount: 100,
        idempotencyKey: 'unique-key-1',
      });
      expect(result1).toEqual(result2);
      expect(service.findOne(wallet.id).balance).toBe(100);
    });
  });

  describe('transfer', () => {
    it('should transfer funds between wallets', () => {
      const fromWallet = service.createWallet({});
      const toWallet = service.createWallet({});

      service.fundWallet(fromWallet.id, { amount: 100 });

      const result = service.transfer({
        fromWalletId: fromWallet.id,
        toWalletId: toWallet.id,
        amount: 50,
      });

      expect(result.fromWallet.balance).toBe(50);
      expect(result.toWallet.balance).toBe(50);
      expect(result.transactions).toHaveLength(2);
      expect(result.transactions[0].type).toBe('TRANSFER_OUT');
      expect(result.transactions[1].type).toBe('TRANSFER_IN');
    });

    it('should throw InsufficientBalanceException when balance is not enough', () => {
      const fromWallet = service.createWallet({});
      const toWallet = service.createWallet({});

      service.fundWallet(fromWallet.id, { amount: 50 });

      expect(() =>
        service.transfer({
          fromWalletId: fromWallet.id,
          toWalletId: toWallet.id,
          amount: 100,
        }),
      ).toThrow(InsufficientBalanceException);
    });

    it('should throw NotFoundException for non-existent sender wallet', () => {
      const toWallet = service.createWallet({});

      expect(() =>
        service.transfer({
          fromWalletId: 'non-existent-id',
          toWalletId: toWallet.id,
          amount: 50,
        }),
      ).toThrow(NotFoundException);
    });

    it('should throw NotFoundException for non-existent receiver wallet', () => {
      const fromWallet = service.createWallet({});
      service.fundWallet(fromWallet.id, { amount: 100 });

      expect(() =>
        service.transfer({
          fromWalletId: fromWallet.id,
          toWalletId: 'non-existent-id',
          amount: 50,
        }),
      ).toThrow(NotFoundException);
    });

    it('should support idempotency for transfers', () => {
      const fromWallet = service.createWallet({});
      const toWallet = service.createWallet({});

      service.fundWallet(fromWallet.id, { amount: 100 });

      const result1 = service.transfer({
        fromWalletId: fromWallet.id,
        toWalletId: toWallet.id,
        amount: 50,
        idempotencyKey: 'transfer-key-1',
      });

      const result2 = service.transfer({
        fromWalletId: fromWallet.id,
        toWalletId: toWallet.id,
        amount: 50,
        idempotencyKey: 'transfer-key-1',
      });

      expect(result1).toEqual(result2);
      expect(service.findOne(fromWallet.id).balance).toBe(50);
      expect(service.findOne(toWallet.id).balance).toBe(50);
    });
  });

  describe('getTransactionHistory', () => {
    it('should return transaction history for a wallet', () => {
      const wallet = service.createWallet({});
      service.fundWallet(wallet.id, { amount: 100 });
      service.fundWallet(wallet.id, { amount: 50 });

      const history = service.getTransactionHistory(wallet.id);
      expect(history).toHaveLength(2);
      expect(history[0].amount).toBe(50);
      expect(history[1].amount).toBe(100);
    });

    it('should return empty array for wallet with no transactions', () => {
      const wallet = service.createWallet({});
      const history = service.getTransactionHistory(wallet.id);
      expect(history).toHaveLength(0);
    });

    it('should throw NotFoundException for non-existent wallet', () => {
      expect(() =>
        service.getTransactionHistory('non-existent-id'),
      ).toThrow(NotFoundException);
    });
  });

  describe('getWalletWithTransactions', () => {
    it('should return wallet with its transaction history', () => {
      const wallet = service.createWallet({});
      service.fundWallet(wallet.id, { amount: 100 });

      const result = service.getWalletWithTransactions(wallet.id);
      expect(result.wallet).toBeDefined();
      expect(result.wallet.id).toBe(wallet.id);
      expect(result.transactions).toHaveLength(1);
    });
  });
});
