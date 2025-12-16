import { Test, TestingModule } from '@nestjs/testing';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';

describe('WalletController', () => {
  let controller: WalletController;
  let service: WalletService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WalletController],
      providers: [WalletService],
    }).compile();

    controller = module.get<WalletController>(WalletController);
    service = module.get<WalletService>(WalletService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a wallet', () => {
      const result = controller.create({});
      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(result.balance).toBe(0);
    });
  });

  describe('findAll', () => {
    it('should return all wallets', () => {
      controller.create({});
      controller.create({});
      const result = controller.findAll();
      expect(result).toHaveLength(2);
    });
  });

  describe('findOne', () => {
    it('should return wallet with transactions', () => {
      const wallet = controller.create({});
      const result = controller.findOne(wallet.id);
      expect(result.wallet).toBeDefined();
      expect(result.transactions).toBeDefined();
    });
  });

  describe('fund', () => {
    it('should fund a wallet', () => {
      const wallet = controller.create({});
      const result = controller.fund(wallet.id, { amount: 100 });
      expect(result.wallet.balance).toBe(100);
      expect(result.transaction).toBeDefined();
    });
  });

  describe('transfer', () => {
    it('should transfer between wallets', () => {
      const fromWallet = controller.create({});
      const toWallet = controller.create({});

      controller.fund(fromWallet.id, { amount: 100 });

      const result = controller.transfer({
        fromWalletId: fromWallet.id,
        toWalletId: toWallet.id,
        amount: 50,
      });

      expect(result.fromWallet.balance).toBe(50);
      expect(result.toWallet.balance).toBe(50);
    });
  });
});
