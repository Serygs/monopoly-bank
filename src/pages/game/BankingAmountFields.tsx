import { AmountSelector } from '../../components/AmountSelector';
import { Button, FieldHint, MoneyValue } from '../../components/ui';
import type { BankingForm } from './useBankingDialog';

function FixedPayments({ form }: { form: BankingForm }) {
  const { t, inputs, handlers } = form;
  const { settings } = inputs;
  if (form.fields.action !== 'PLAYER_TO_BANK' || settings === null) return null;
  const chips = [
    ['incomeTax', settings.incomeTax],
    ['luxuryTax', settings.luxuryTax],
    ['jailFine', settings.jailFine],
  ] as const;
  return (
    <div
      className="mb-(--mb-space-2) grid gap-(--mb-space-2) short-screen:mb-[6px]"
      role="group"
      aria-label={t('fixedPayments')}
    >
      <span className="text-small font-semibold text-secondary short-screen:sr-only">
        {t('fixedPayments')}
      </span>
      <div className="grid grid-cols-3 gap-(--mb-space-2)">
        {chips.map(([key, fixedAmount]) => (
          <Button
            key={key}
            variant="secondary"
            className="px-[6px]! short-screen:min-h-[44px]! short-screen:py-[2px]!"
            onClick={() =>
              handlers.reviewFixedPayment(
                t(key),
                fixedAmount,
                key !== 'jailFine' && inputs.rules.freeParkingJackpot,
              )
            }
          >
            <span className="grid min-w-0 gap-[2px] text-small leading-[1.15] short-screen:text-[0.72rem]">
              <span>{t(key)}</span>
              <span className="sr-only"> · </span>
              <MoneyValue amount={fixedAmount} currency={inputs.currency} />
            </span>
          </Button>
        ))}
      </div>
    </div>
  );
}

function showsAmountSelector(form: BankingForm): boolean {
  const { action } = form.fields;
  const { loan } = form.d;
  if (!form.d.amountRequired || action === 'MORTGAGE_REDEMPTION') return false;
  return action !== 'LOAN_REPAYMENT' || (loan.selected !== null && !loan.isBankRepayment);
}

export function BankingAmountFields({ form }: { form: BankingForm }) {
  const { t, inputs, fields, props, presets, handlers, d } = form;
  return (
    <>
      <FixedPayments form={form} />
      {d.requestAction === 'TO_JACKPOT' && <FieldHint>{t('payToPotHint')}</FieldHint>}
      {showsAmountSelector(form) && (
        <AmountSelector
          value={fields.amount}
          onChange={handlers.changeAmount}
          currency={inputs.currency}
          favorites={props.favoriteAmounts}
          recent={props.recentAmounts}
          presets={presets}
          onToggleFavorite={props.onToggleFavorite}
          onQuickAmountSelect={handlers.reviewQuickAmount}
          split
        />
      )}
    </>
  );
}
