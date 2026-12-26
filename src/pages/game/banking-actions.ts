import type { ActionType } from './game-page-helpers';

const actionSet = (...actions: ActionType[]): ReadonlySet<ActionType> => new Set(actions);

export const tileActions = actionSet(
  'PROPERTY_PURCHASE',
  'MORTGAGE',
  'PAY_RENT',
  'PROPERTY_BUILD',
  'PROPERTY_SELL_BUILDING',
);

export const buildActions = actionSet('PROPERTY_BUILD', 'PROPERTY_SELL_BUILDING');

export const targetActions = actionSet('PLAYER_TO_PLAYER', 'LOAN_ISSUE');

export const reviewOnlyActions = actionSet('PASS_GO', 'JACKPOT_PAYOUT');

export const mortgageActions = actionSet('MORTGAGE', 'MORTGAGE_REDEMPTION');

export const loanActions = actionSet('LOAN_ISSUE', 'LOAN_REPAYMENT', 'BANK_LOAN');

export const commentlessActions = actionSet(
  ...mortgageActions,
  ...loanActions,
  'PROPERTY_PURCHASE',
  'PROPERTY_BUILD',
  'PROPERTY_SELL_BUILDING',
  'PAY_RENT',
);

export const amountlessResultActions = actionSet(
  ...reviewOnlyActions,
  ...mortgageActions,
  'PROPERTY_PURCHASE',
  'PROPERTY_BUILD',
  'PROPERTY_SELL_BUILDING',
  'PAY_RENT',
);

/**
 * A payment that can be undone is recorded by the button that names it, and offers Undo after.
 * One that cannot is shown for review first: the pot, loans, and the free-text mortgages of a game
 * without a board. A changed purchase price keeps its own extra confirmation.
 */
export function needsReview(input: {
  action: ActionType | null;
  payToPot: boolean;
  hasBoard: boolean;
  priceOverride: boolean;
}): boolean {
  const { action } = input;
  if (input.payToPot || input.priceOverride) return true;
  if (action === 'JACKPOT_PAYOUT' || action === 'BANK_LOAN' || action === 'LOAN_REPAYMENT')
    return true;
  return !input.hasBoard && (action === 'MORTGAGE' || action === 'MORTGAGE_REDEMPTION');
}

export function isIn(set: ReadonlySet<ActionType>, action: ActionType | null): boolean {
  return action !== null && set.has(action);
}
