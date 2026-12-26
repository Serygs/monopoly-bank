import type {
  WalletMenuEntry,
  WalletMenuItem,
  WalletMenuTone,
} from '../../components/game/WalletMenu';
import {
  actionLabel,
  primaryWalletActions,
  walletActionTone,
  type ActionType,
} from './game-page-helpers';
import type { WalletSection } from './banking-dialog-fields';
import type { BankingForm } from './useBankingDialog';

interface Entry {
  key: ActionType;
  show: boolean;
}

/** Red when the action takes money out of the wallet, green when it brings money in. */
const toneOf = (key: ActionType): WalletMenuTone => walletActionTone(key);

function actionItem(form: BankingForm, key: ActionType): WalletMenuItem {
  return {
    key,
    label: actionLabel(key, form.t),
    tone: toneOf(key),
    onSelect: () => form.handlers.select(key),
  };
}

const actionItems = (form: BankingForm, entries: readonly Entry[]): WalletMenuItem[] =>
  entries.filter((entry) => entry.show).map(({ key }) => actionItem(form, key));

/**
 * The frequent actions. On a board rent and buying come first and paying a player moves into the
 * group submenu; passing GO exactly is its own tile under the exact-GO rule.
 */
export function primaryItems(form: BankingForm): WalletMenuItem[] {
  const { rules, passGoReward } = form.inputs;
  const hasBoard = form.d.board !== null;
  const keys: ActionType[] = hasBoard
    ? [
        'PAY_RENT',
        ...(form.items.buy.length > 0 ? (['PROPERTY_PURCHASE'] as const) : []),
        'PLAYER_TO_BANK',
        'BANK_TO_PLAYER',
      ]
    : primaryWalletActions.filter((key) => key !== 'PASS_GO');
  const pass = (exact: boolean): WalletMenuItem => ({
    key: exact ? 'PASS_GO_EXACT' : 'PASS_GO',
    label: exact ? form.t('passGoExactShort') : actionLabel('PASS_GO', form.t),
    detail: `+${form.money(exact ? passGoReward * 2 : passGoReward)}`,
    tone: toneOf('PASS_GO'),
    onSelect: () => form.handlers.select('PASS_GO', exact),
  });
  return [
    ...keys.map((key) => actionItem(form, key)),
    pass(false),
    ...(rules.doubleRewardOnExactGo ? [pass(true)] : []),
  ];
}

function propertyItems(form: BankingForm): WalletMenuItem[] {
  const { d, props, t, auctionBusy, canAuction } = form;
  const hasBoard = d.board !== null;
  const extra: WalletMenuItem[] = [];
  if (hasBoard && props.onStartTrade !== undefined)
    extra.push({
      key: 'PROPERTY_TRANSFER',
      label: actionLabel('PROPERTY_TRANSFER', t),
      onSelect: props.onStartTrade,
    });
  const onStartAuction = props.onStartAuction;
  if (canAuction && onStartAuction !== undefined)
    extra.push({
      key: 'AUCTION',
      label: t('auctionPutUp'),
      disabled: auctionBusy,
      onSelect: () => onStartAuction(''),
    });
  // On a board the streets themselves carry building and mortgaging.
  return [
    ...actionItems(form, [
      { key: 'MORTGAGE', show: !hasBoard },
      { key: 'MORTGAGE_REDEMPTION', show: !hasBoard && d.mortgage.playerMortgages.length > 0 },
    ]),
    ...extra,
  ];
}

function loanItems(form: BankingForm): WalletMenuItem[] {
  const { rules } = form.inputs;
  return actionItems(form, [
    { key: 'LOAN_ISSUE', show: rules.playerLoans },
    { key: 'BANK_LOAN', show: rules.bankLoans },
    { key: 'LOAN_REPAYMENT', show: form.d.loan.repayable.length > 0 },
  ]);
}

function groupItems(form: BankingForm): WalletMenuItem[] {
  return actionItems(form, [
    { key: 'PLAYER_TO_PLAYER', show: form.d.board !== null },
    { key: 'PLAYER_TO_ALL', show: true },
    { key: 'ALL_TO_PLAYER', show: true },
  ]);
}

export function sectionItems(form: BankingForm, section: WalletSection): WalletMenuItem[] {
  return { property: propertyItems, loans: loanItems, group: groupItems }[section](form);
}

export const sectionLabelKeys = {
  property: 'walletGroupProperty',
  loans: 'walletGroupLoans',
  group: 'walletGroupGroup',
} as const;

/** The submenus that have something in them, and the Free Parking pot under its rule. */
export function menuEntries(form: BankingForm): WalletMenuEntry[] {
  const { t, inputs, handlers } = form;
  const sections = (['property', 'loans', 'group'] as const)
    .filter(
      (key) => (key === 'property' && form.d.board !== null) || sectionItems(form, key).length,
    )
    .map((key) => ({
      key,
      icon: key,
      label: t(sectionLabelKeys[key]),
      onSelect: () => handlers.openSection(key),
    }));
  if (!inputs.rules.freeParkingJackpot) return sections;
  const filled = inputs.jackpot > 0;
  return [
    ...sections,
    {
      key: 'JACKPOT_PAYOUT',
      icon: 'fund',
      label: actionLabel('JACKPOT_PAYOUT', t),
      detail: filled ? form.money(inputs.jackpot) : t('jackpotEmptyShort'),
      tone: filled ? toneOf('JACKPOT_PAYOUT') : undefined,
      disabled: !filled,
      onSelect: () => handlers.select('JACKPOT_PAYOUT'),
    },
  ];
}
