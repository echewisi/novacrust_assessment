import { IsOptional, IsIn } from 'class-validator';

export class CreateWalletDto {
  @IsOptional()
  @IsIn(['USD'])
  currency?: 'USD' = 'USD';
}
