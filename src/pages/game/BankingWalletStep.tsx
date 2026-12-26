import { WalletMenu, WalletMenuList } from '../../components/game/WalletMenu';
import { Button, FieldHint, MoneyValue, Notice, SheetActions } from '../../components/ui';
import { formatMoney } from '../../utils/money';
import { loanOutstanding } from '../../utils/loans';
import { StepBody } from './banking-dialog-parts';
import { balanceClass, bankruptcyClass, stepFooterClass } from './banking-dialog-styles';
import { menuEntries, primaryItems, sectionItems } from './banking-wallet-menu';
import { StreetActions, StreetList } from './BankingStreets';
import type { BankingForm } from './useBankingDialog';

function OverdueNotice({ form }: { form: BankingForm }) {
  const { t, money, d, handlers } = form;
  const loan = d.loan.bankLoan;
  if (loan?.rounds?.overdue !== true) return null;
  return (
    <Notice tone="error" className="mb-(--mb-space-3)">
      <span className="block">
        {t('settleLoanPrompt', { amount: money(loanOutstanding(loan)), round: loan.rounds.round })}
      </span>
      <Button
        variant="danger"
        className="mt-(--mb-space-2)"
        onClick={() => handlers.settleBankLoan(loan)}
      >
        {t('settleLoan')}
      </Button>
    </Notice>
  );
}

function BalanceCard({ form }: { form: BankingForm }) {
  const { t, inputs, funds } = form;
  const { player, currency } = inputs;
  return (
    <section
      className={balanceClass}
      aria-label={t('walletBalanceAria', {
        name: player.name,
        balance: formatMoney(funds.available, currency),
      })}
    >
      <span>{t('availableBalance')}</span>
      <strong>
        <MoneyValue amount={funds.available} currency={currency} />
      </strong>
    </section>
  );
}

function Home({ form }: { form: BankingForm }) {
  const { t, props, inputs, funds, auctionBusy, canAuction, transactionError } = form;
  return (
    <>
      {transactionError !== null && <Notice tone="error">{transactionError}</Notice>}
      <BalanceCard form={form} />
      {funds.reserved > 0 && (
        <FieldHint>{t('auctionReservedYours', { amount: form.money(funds.reserved) })}</FieldHint>
      )}
      <OverdueNotice form={form} />
      <WalletMenu primary={primaryItems(form)} entries={menuEntries(form)}>
        {canAuction && auctionBusy && <FieldHint>{t('auctionActionBusy')}</FieldHint>}
        <div className="grid grid-cols-2 items-center gap-[10px]">
          <Button
            variant="quiet"
            aria-label={t('viewPlayerHistory', { name: inputs.player.name })}
            onClick={() => props.onViewHistory(inputs.player)}
          >
            {t('walletHistory')}
          </Button>
          {/* Quiet: a final step should not be the brightest thing in the menu. */}
          <button type="button" className={bankruptcyClass} onClick={props.onBankrupt}>
            {t('declareBankrupt')}
          </button>
        </div>
      </WalletMenu>
    </>
  );
}

function Section({ form }: { form: BankingForm }) {
  const { section, streetId } = form.fields;
  if (section === null) return <Home form={form} />;
  const street = form.d.views.find((view) => view.tile.id === streetId);
  if (section === 'property' && street !== undefined)
    return <StreetActions form={form} view={street} />;
  return (
    <div className="grid gap-(--mb-space-4)">
      {section === 'property' && form.d.board !== null && <StreetList form={form} />}
      <WalletMenuList items={sectionItems(form, section)} />
    </div>
  );
}

/** The wallet's menu screens; the way back or out is always the bar at the foot. */
export function BankingWalletStep({ form }: { form: BankingForm }) {
  const { t, fields, handlers, props } = form;
  const back = () =>
    fields.streetId === '' ? handlers.openSection(null) : handlers.openStreet('');
  return (
    <>
      <StepBody>
        <Section form={form} />
      </StepBody>
      <SheetActions className={stepFooterClass}>
        <Button variant="secondary" onClick={fields.section === null ? props.onClose : back}>
          {t(fields.section === null ? 'close' : 'back')}
        </Button>
      </SheetActions>
    </>
  );
}
