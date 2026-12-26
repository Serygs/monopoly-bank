import { Button, Notice, SheetActions } from '../../components/ui';
import { BankingAmountFields } from './BankingAmountFields';
import { CommentField } from './BankingCommentField';
import { BankingLoanFields } from './BankingLoanFields';
import { BankingProblems } from './BankingProblems';
import { BankingPropertyHints, BankingPropertyPickers } from './BankingPropertyFields';
import { BankingTargetFields } from './BankingTargetFields';
import { StepBody } from './banking-dialog-parts';
import { stepFooterClass } from './banking-dialog-styles';
import { actionDescription, type ActionType } from './game-page-helpers';
import type { BankingForm } from './useBankingDialog';

/** Money the action brings into the wallet, so its button reads "Receive". */
const incoming = new Set<ActionType>(['BANK_TO_PLAYER', 'ALL_TO_PLAYER', 'MORTGAGE', 'PASS_GO']);

/** The button that records says what it moves; it is the last look before the money does. */
function primaryLabel(form: BankingForm, action: ActionType): string {
  const { t, d, money, submitting, transactionError, reviewed, batchSize } = form;
  if (reviewed) return t('reviewTransaction');
  if (submitting) return t('recording');
  if (transactionError !== null) return t('tryAgain');
  if (action === 'LOAN_ISSUE') return t('requestLoanAction');
  const receive = incoming.has(action) || action === 'PROPERTY_SELL_BUILDING';
  // Only players still in the game take part in a group transfer.
  const perPlayer =
    action === 'PLAYER_TO_ALL' || action === 'ALL_TO_PLAYER'
      ? d.recipients.filter((candidate) => candidate.status !== 'BANKRUPT').length
      : 1;
  const value =
    action === 'PASS_GO'
      ? d.reward
      : batchSize > 1 && action === 'MORTGAGE_REDEMPTION'
        ? d.mortgage.redemptionAmount
        : d.amountValue * perPlayer;
  if (value <= 0) return t(receive ? 'receiveAction' : 'payAction');
  return t(receive ? 'receiveAmount' : 'payAmount', { amount: money(value) });
}

export function BankingFormStep({ form, action }: { form: BankingForm; action: ActionType }) {
  const { t, money, inputs, d, valid, handlers, transactionError, canRaise, waitingShortfall } =
    form;
  const tapToPay =
    (action === 'PAY_RENT' || action === 'PROPERTY_PURCHASE') &&
    form.fields.tileId === '' &&
    !form.fields.overrideOn;
  return (
    <>
      <StepBody column>
        <p className="sr-only">{actionDescription(action, inputs.player.name, t)}</p>
        {waitingShortfall !== null && (
          <Notice tone="info">{t('raiseReminder', { amount: money(waitingShortfall) })}</Notice>
        )}
        {transactionError !== null && <Notice tone="error">{transactionError}</Notice>}
        <BankingTargetFields form={form} />
        <BankingPropertyPickers form={form} />
        <BankingLoanFields form={form} />
        <BankingPropertyHints form={form} />
        {!d.commentless && (
          <div className="mt-(--mb-space-2)">
            <CommentField form={form} />
          </div>
        )}
        {/* Amounts sit at the foot of the screen, under the thumb. */}
        <div className="mt-auto">
          <BankingAmountFields form={form} />
        </div>
        <BankingProblems form={form} />
        {action === 'LOAN_ISSUE' && d.target !== undefined && d.target !== null && (
          <Notice tone="info">{t('loanRequestNotice', { name: d.target.name })}</Notice>
        )}
      </StepBody>
      <SheetActions className={stepFooterClass}>
        <Button variant="secondary" onClick={handlers.leaveForm}>
          {t('back')}
        </Button>
        {/* In a tap-to-pay list the tap is the button, until something is left selected. */}
        {tapToPay ? null : canRaise ? (
          <Button variant="primary" onClick={handlers.openRaise}>
            {t('raiseFunds')}
          </Button>
        ) : (
          <Button
            variant="primary"
            disabled={!valid || form.submitting}
            aria-describedby={d.build.buildMode !== null && !valid ? 'building-reason' : undefined}
            onClick={form.reviewed ? handlers.review : () => void form.submit()}
          >
            {primaryLabel(form, action)}
          </Button>
        )}
      </SheetActions>
    </>
  );
}
