import type { PropertyGroupId } from '../../../shared/board';
import { redemptionCost } from '../../../shared/domain/mortgage';
import type { InterestRatePercent, Loan, Mortgage } from '../../../shared/types/monopoly';
import { activeBankLoan, loanOutstanding } from '../../utils/loans';
import type { BankingDialogProps } from './banking-dialog-types';
import { emptyRaisePlan, type RaisePlan } from './banking-raise-plan';
import type { ActionType } from './game-page-helpers';

export type BankingInputs = Required<
  Pick<
    BankingDialogProps,
    | 'player'
    | 'players'
    | 'passGoReward'
    | 'currency'
    | 'rules'
    | 'settings'
    | 'mortgages'
    | 'properties'
    | 'loans'
    | 'bankLoanCooldowns'
    | 'jackpot'
    | 'auction'
    | 'settleOnOpen'
  >
> &
  Pick<BankingDialogProps, 'startingBalance' | 'initialAction' | 'initialTileId'>;

/** A wallet submenu, opened as its own screen. */
export type WalletSection = 'property' | 'loans' | 'group';

export interface BankingFields {
  action: ActionType | null;
  /** The submenu the wallet is on; a form opened from it comes back to it. */
  section: WalletSection | null;
  /** Board games: the own street whose actions are open. */
  streetId: string;
  /** A tap that already says everything (a rent card, passing GO) records at once. */
  autoSubmit: boolean;
  tileId: string;
  diceSum: string;
  targetId: string;
  amount: string;
  comment: string;
  commentOpen: boolean;
  confirming: boolean;
  exactLanding: boolean;
  payToPot: boolean;
  propertyName: string;
  noBuildings: boolean;
  overrideOn: boolean;
  overridePrice: string;
  overrideConfirmed: boolean;
  buildGroup: PropertyGroupId | '';
  buildLevels: Record<string, number> | null;
  mortgageId: string;
  /**
   * Board games: every tile chosen to mortgage, or every mortgage chosen to redeem. `tileId` /
   * `mortgageId` hold the first of them; each one is recorded as its own operation.
   */
  batchIds: string[];
  loanId: string;
  ratePercent: InterestRatePercent | null;
  cooldownRounds: number | null;
  cooldownAcknowledged: boolean;
  /** The "Find funds" menu is open over a payment the player cannot cover yet. */
  raising: boolean;
  raiseConfirming: boolean;
  raisePlan: RaisePlan;
  /** The payment waiting behind a form opened from that menu; it comes back when the form is done. */
  resume: BankingFields | null;
}

const clearedFields: Omit<BankingFields, 'action' | 'section' | 'streetId'> = {
  autoSubmit: false,
  tileId: '',
  diceSum: '',
  targetId: '',
  amount: '',
  comment: '',
  commentOpen: false,
  confirming: false,
  exactLanding: false,
  payToPot: false,
  propertyName: '',
  noBuildings: false,
  overrideOn: false,
  overridePrice: '',
  overrideConfirmed: false,
  buildGroup: '',
  buildLevels: null,
  mortgageId: '',
  batchIds: [],
  loanId: '',
  ratePercent: null,
  cooldownRounds: null,
  cooldownAcknowledged: false,
  raising: false,
  raiseConfirming: false,
  raisePlan: emptyRaisePlan,
  resume: null,
};

function settledBankLoan(inputs: BankingInputs): Loan | null {
  return inputs.rules.bankLoans && inputs.settleOnOpen
    ? activeBankLoan(inputs.loans, inputs.player.id)
    : null;
}

function quickRedemption(inputs: BankingInputs): Mortgage | undefined {
  const quickEntry =
    inputs.settings?.board != null &&
    inputs.initialAction === 'MORTGAGE_REDEMPTION' &&
    inputs.initialTileId !== undefined;
  return quickEntry
    ? inputs.mortgages.find(
        (item) => item.playerId === inputs.player.id && item.tileId === inputs.initialTileId,
      )
    : undefined;
}

function openingAction(inputs: BankingInputs, bankLoan: Loan | null): ActionType | null {
  if (bankLoan !== null) return 'LOAN_REPAYMENT';
  return inputs.settings?.board == null ? null : (inputs.initialAction ?? null);
}

function openingBatch(inputs: BankingInputs, redemption: Mortgage | undefined): string[] {
  if (redemption !== undefined) return [redemption.id];
  return inputs.settings?.board != null &&
    inputs.initialAction === 'MORTGAGE' &&
    inputs.initialTileId !== undefined
    ? [inputs.initialTileId]
    : [];
}

function openingAmount(bankLoan: Loan | null, redemption: Mortgage | undefined): string {
  if (bankLoan !== null) return String(loanOutstanding(bankLoan));
  return redemption === undefined ? '' : String(redemptionCost(redemption.mortgageValue));
}

export function initialFields(inputs: BankingInputs): BankingFields {
  const bankLoan = settledBankLoan(inputs);
  const redemption = quickRedemption(inputs);
  return {
    ...clearedFields,
    action: openingAction(inputs, bankLoan),
    section: null,
    streetId: '',
    tileId: inputs.initialAction === 'MORTGAGE_REDEMPTION' ? '' : (inputs.initialTileId ?? ''),
    amount: openingAmount(bankLoan, redemption),
    mortgageId: redemption?.id ?? '',
    batchIds: openingBatch(inputs, redemption),
    loanId: bankLoan?.id ?? '',
  };
}

export function selectActionPatch(
  next: ActionType | null,
  exact: boolean,
  exactComment: string,
): Partial<BankingFields> {
  return {
    ...clearedFields,
    action: next,
    exactLanding: exact,
    comment: exact ? exactComment : '',
    confirming: next === 'JACKPOT_PAYOUT',
    autoSubmit: next === 'PASS_GO',
  };
}

export function chooseLoanPatch(loan: Loan): Partial<BankingFields> {
  return {
    loanId: loan.id,
    ratePercent: null,
    amount: String(loanOutstanding(loan)),
    payToPot: false,
  };
}

/** `ids` with `id` added, or removed when it was already there. */
export function toggledIds(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((candidate) => candidate !== id) : [...ids, id];
}

/** Board games: the tiles chosen to mortgage; the first also drives the single-tile fields. */
export function mortgageTilesPatch(tileIds: string[]): Partial<BankingFields> {
  return { batchIds: tileIds, tileId: tileIds[0] ?? '' };
}

/** Board games: the mortgages chosen to redeem; the amount is what redeeming all of them costs. */
export function redemptionsPatch(chosen: readonly Mortgage[]): Partial<BankingFields> {
  const total = chosen.reduce((sum, item) => sum + redemptionCost(item.mortgageValue), 0);
  return {
    batchIds: chosen.map((item) => item.id),
    mortgageId: chosen[0]?.id ?? '',
    amount: chosen.length === 0 ? '' : String(total),
    payToPot: false,
  };
}

export function chooseMortgagePatch(mortgage: Mortgage): Partial<BankingFields> {
  return {
    mortgageId: mortgage.id,
    amount: String(redemptionCost(mortgage.mortgageValue)),
    payToPot: false,
  };
}
