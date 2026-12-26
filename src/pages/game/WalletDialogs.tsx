import type { ComponentProps } from 'react';
import { reversibleTransaction } from '../../../shared/domain/reversal';
import type { Player, Transaction } from '../../../shared/types/monopoly';
import { monopolyBankApi } from '../../api/monopoly-bank-api';
import { apiErrorMessage } from '../../i18n/api-errors';
import { useFeedback } from '../../components/ui';
import { useLanguage } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/translations';
import { playPaymentFeedback, vibrate } from '../../utils/feedback';
import { BankingDialog } from './BankingDialog';
import { BankruptcyDialog } from './BankruptcyDialog';
import type { GameContext } from './game-context';
import { applyBankingResponse, type ActionType } from './game-page-helpers';

const completionMessage: Partial<Record<ActionType, TranslationKey>> = {
  PROPERTY_PURCHASE: 'propertyBought',
  PROPERTY_BUILD: 'buildingBuilt',
  PROPERTY_SELL_BUILDING: 'buildingSold',
  PAY_RENT: 'rentPaid',
  MORTGAGE: 'mortgageRecorded',
  MORTGAGE_REDEMPTION: 'redemptionRecorded',
  LOAN_REPAYMENT: 'loanRepaid',
  BANK_LOAN: 'bankLoanRecorded',
  JACKPOT_PAYOUT: 'jackpotCollected',
};

type BankingProps = ComponentProps<typeof BankingDialog>;
type Completed = Parameters<BankingProps['onCompleted']>;

function useWalletCompletion(ctx: GameContext) {
  const { t } = useLanguage();
  const notify = useFeedback();
  const { preferences, setDetails, dialogs } = ctx;
  const closeWallet = () => dialogs.wallet.setSelectedPlayer(null);
  /** Records the reversal of the operation just made; the toast's button is the decision. */
  const undo = (transaction: Transaction) => {
    void monopolyBankApi
      .createTransaction(
        ctx.gameId,
        { type: 'REVERSAL', transactionId: transaction.id },
        crypto.randomUUID(),
      )
      .then((result) => {
        if ('paymentRequests' in result) return;
        setDetails((current) =>
          current === null ? current : applyBankingResponse(current, result),
        );
        notify({ tone: 'success', message: t('operationUndone') });
      })
      .catch((error: unknown) =>
        notify({ tone: 'error', message: apiErrorMessage(error, t, 'unableRecordTransaction') }),
      );
  };
  const completed = (
    ...[players, action, amount, mortgages, loans, cooldowns, jackpot, changed, recorded]: Completed
  ) => {
    playPaymentFeedback(preferences.sound);
    vibrate(35, preferences.vibration);
    // Functional: live events may have landed while the request was in flight, and a copy taken
    // at render time would overwrite them (a tile bought by someone else would turn free again).
    setDetails((current) => {
      if (current === null) return current;
      const applied = applyBankingResponse(current, {
        players,
        mortgages,
        loans,
        bankLoanCooldowns: cooldowns,
        jackpot,
        properties: changed,
      });
      const recent =
        amount === null
          ? current.recentAmounts
          : [amount, ...(current.recentAmounts ?? []).filter((value) => value !== amount)].slice(
              0,
              5,
            );
      return { ...applied, recentAmounts: recent };
    });
    // Several operations are undone one by one from the history, so only a single one is offered.
    const single = recorded?.length === 1 ? recorded[0] : undefined;
    notify({
      tone: 'success',
      message: t(completionMessage[action] ?? 'paymentSent'),
      ...(single !== undefined && reversibleTransaction(single)
        ? { action: { label: t('undo'), onSelect: () => undo(single) } }
        : {}),
    });
  };
  const raised: BankingProps['onFundsRaised'] = (response) =>
    setDetails((current) => (current === null ? current : applyBankingResponse(current, response)));
  const raiseFinished: BankingProps['onFundsRaiseFinished'] = (action) => {
    playPaymentFeedback(preferences.sound);
    vibrate(35, preferences.vibration);
    const message = action === null ? undefined : completionMessage[action];
    notify({ tone: 'success', message: t(message ?? 'raiseRecorded') });
  };
  const requested = (action: ActionType, lenderName?: string) => {
    ctx.loadPaymentRequests();
    closeWallet();
    const message =
      action === 'LOAN_ISSUE'
        ? t('loanRequestSent', { name: lenderName ?? t('playerFallback') })
        : t('paymentRequestCreated');
    notify({ tone: 'success', message });
  };
  return {
    onCompleted: completed,
    onFundsRaised: raised,
    onFundsRaiseFinished: raiseFinished,
    onPaymentRequested: requested,
  };
}

function bankingDataProps(ctx: GameContext, player: Player) {
  const { gameId, details, view, dialogs } = ctx;
  const { walletIntent, settleLoanOnOpen } = dialogs.wallet;
  const rules = details.game.rules;
  return {
    gameId,
    player,
    players: details.players,
    passGoReward: details.game.passGoReward,
    currency: details.game.currency,
    startingBalance: details.game.startingBalance,
    rules,
    settings: details.game.settings,
    mortgages: details.mortgages ?? [],
    properties: view.properties,
    initialAction: walletIntent?.action,
    initialTileId: walletIntent?.tileId,
    loans: details.loans ?? [],
    bankLoanCooldowns: details.bankLoanCooldowns ?? [],
    jackpot: details.jackpot ?? 0,
    settleOnOpen: settleLoanOnOpen,
    auction: rules.auctions ? (details.auction ?? null) : null,
    favoriteAmounts: details.favoriteAmounts ?? [],
    recentAmounts: details.recentAmounts ?? [],
  };
}

function bankingActionProps(ctx: GameContext, player: Player) {
  const { gameId, setDetails, dialogs } = ctx;
  const { setSelectedPlayer, setBankruptPlayer } = dialogs.wallet;
  const handOff = (open: () => void) => () => {
    open();
    setSelectedPlayer(null);
  };
  return {
    onStartAuction: (lotName: string) => {
      dialogs.prompts.setAuctionPrompt({ player, lotName });
      setSelectedPlayer(null);
    },
    onStartTrade: handOff(() => dialogs.prompts.setTradePrompt({ player, tileId: '' })),
    onToggleFavorite: (amount: number) =>
      void monopolyBankApi
        .toggleFavoriteAmount(gameId, amount)
        .then((favoriteAmounts) =>
          setDetails((current) => (current === null ? current : { ...current, favoriteAmounts })),
        ),
    onClose: () => setSelectedPlayer(null),
    onBankrupt: handOff(() => setBankruptPlayer(player)),
    onViewHistory: (target: Player) => {
      setSelectedPlayer(null);
      dialogs.activity.setScope('ALL');
      dialogs.activity.setPlayerId(target.id);
      dialogs.activity.setOpen(true);
    },
  };
}

function BankingHost({ ctx }: { ctx: GameContext }) {
  const completion = useWalletCompletion(ctx);
  const selected = ctx.dialogs.wallet.selectedPlayer;
  if (selected === null) return null;
  // The current wallet, not the copy from when the dialog opened: the balance must follow.
  const player = ctx.details.players.find(({ id }) => id === selected.id) ?? selected;
  return (
    <BankingDialog
      {...bankingDataProps(ctx, player)}
      {...bankingActionProps(ctx, player)}
      {...completion}
    />
  );
}

function BankruptcyHost({ ctx }: { ctx: GameContext }) {
  const { gameId, details, view, dialogs, setDetails } = ctx;
  const { bankruptPlayer, setBankruptPlayer, setSelectedPlayer } = dialogs.wallet;
  if (bankruptPlayer === null) return null;
  const hasBankLoan =
    details.game.rules.bankLoans &&
    (details.loans ?? []).some(
      (loan) =>
        loan.lenderKind === 'BANK' &&
        loan.state === 'ACTIVE' &&
        loan.borrowerPlayerId === bankruptPlayer.id,
    );
  return (
    <BankruptcyDialog
      gameId={gameId}
      player={bankruptPlayer}
      players={details.players}
      hasBankLoan={hasBankLoan}
      board={view.board}
      properties={view.properties}
      currency={details.game.currency}
      onOpenWallet={(wallet) => {
        setBankruptPlayer(null);
        setSelectedPlayer(wallet);
      }}
      onClose={() => setBankruptPlayer(null)}
      onCompleted={(players, mortgages, loans, bankLoanCooldowns, jackpot, properties) => {
        setDetails((current) =>
          current === null
            ? current
            : applyBankingResponse(
                current,
                { players, mortgages, loans, bankLoanCooldowns, jackpot, properties },
                'replace',
              ),
        );
        setBankruptPlayer(null);
      }}
    />
  );
}

export function WalletDialogs({ ctx }: { ctx: GameContext }) {
  return (
    <>
      <BankingHost ctx={ctx} />
      <BankruptcyHost ctx={ctx} />
    </>
  );
}
