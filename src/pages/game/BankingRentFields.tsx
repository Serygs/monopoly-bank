import { useRef } from 'react';
import { propertyGroupKeys, useBuildingLabel } from '../../components/game/property-labels';
import { Button, FieldError, FieldHint } from '../../components/ui';
import { isDiceSum, propertyGroupColors, tileRent } from '../../utils/property-view';
import { TileCard } from './BankingTileCard';
import type { BankingForm } from './useBankingDialog';

const diceSums = Array.from({ length: 11 }, (_, index) => index + 2).filter(isDiceSum);

function DiceFields({ form }: { form: BankingForm }) {
  const { t, money, fields, d, handlers } = form;
  const view = d.selectedTile;
  if (d.board === null || view === null) return null;
  const rent = tileRent(d.board, d.views, view);
  return (
    <fieldset className="m-0 grid gap-(--mb-space-3) border-0 p-0">
      <legend className="mb-(--mb-space-2) font-semibold text-primary">
        {view.tile.name}: {t('rentDiceSum')}
      </legend>
      <div className="grid grid-cols-3 gap-[8px]">
        {diceSums.map((sum) => (
          <Button
            key={sum}
            variant="secondary"
            aria-pressed={fields.diceSum === String(sum)}
            disabled={form.submitting || rent.kind !== 'dice'}
            onClick={() => handlers.payDice(sum)}
          >
            {sum}
          </Button>
        ))}
      </div>
      {d.diceSumInvalid && (
        <FieldError as="p" announce>
          {t('rentDiceSumInvalid')}
        </FieldError>
      )}
      {d.rentAmount !== null && <strong aria-live="polite">{money(d.rentAmount)}</strong>}
    </fieldset>
  );
}

/**
 * Every tile that can charge the payer, in board order, with its owner on the card: the player
 * looks for the colour and the name of where they landed. The swatches jump to a colour group.
 */
export function RentFields({ form }: { form: BankingForm }) {
  const { t, money, inputs, d, items, handlers } = form;
  const buildingLabel = useBuildingLabel();
  const listRef = useRef<HTMLDivElement>(null);
  const { board, views } = d;
  if (board === null) return null;
  if (d.selectedTile?.tile.type === 'utility') return <DiceFields form={form} />;
  const tiles = items.rent.map((item) => item.view).sort((a, b) => a.tile.pos - b.tile.pos);
  if (tiles.length === 0) return <FieldHint>{t('tilePickerEmpty')}</FieldHint>;
  const groups = [...new Set(tiles.map((view) => view.tile.group))];
  const jump = (group: string) =>
    listRef.current
      ?.querySelector(`[data-group="${group}"]`)
      ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  return (
    <div className="grid gap-(--mb-space-3)">
      {groups.length > 1 && (
        <div className="sticky top-0 z-1 flex gap-[6px] bg-surface-elevated py-[4px]">
          {groups.map((group) => (
            <button
              key={group}
              type="button"
              className="min-h-(--mb-control-height-md) min-w-0 flex-1 rounded-control border-0"
              style={{ background: propertyGroupColors[group] }}
              aria-label={t('jumpToGroup', { group: t(propertyGroupKeys[group]) })}
              onClick={() => jump(group)}
            />
          ))}
        </div>
      )}
      <div ref={listRef} className="grid gap-[6px] md:grid-cols-2">
        {tiles.map((view) => {
          const rent = tileRent(board, views, view);
          const owner = inputs.players.find(({ id }) => id === view.ownerPlayerId)?.name ?? '';
          const buildings = buildingLabel(view.houses);
          return (
            <TileCard
              key={view.tile.id}
              groupId={view.tile.group}
              color={propertyGroupColors[view.tile.group]}
              name={view.tile.name}
              note={buildings === null ? owner : `${owner} · ${buildings}`}
              value={
                rent.kind === 'amount'
                  ? money(rent.amount)
                  : rent.kind === 'dice'
                    ? `×${rent.multiplier}`
                    : undefined
              }
              onSelect={() => handlers.payTile(view)}
            />
          );
        })}
      </div>
    </div>
  );
}
