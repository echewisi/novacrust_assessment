export type TransactionType = 'FUND' | 'TRANSFER_IN' | 'TRANSFER_OUT';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  walletId: string;
  relatedWalletId?: string;
  idempotencyKey?: string;
  createdAt: Date;
}
