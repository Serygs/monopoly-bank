import { redemptionCost } from '../../../shared/domain/mortgage';
import { WalletMenuList, type WalletMenuItem } from '../../components/game/WalletMenu';
import { useBuildingLabel } from '../../components/game/property-labels';
import { FieldHint } from '../../components/ui';
import {
  buildableTiles,
  cardsOwnedBy,
  groupStreets,
  previewBuildings,
  propertyGroupColors,
  sellableTiles,
  type TileView,
} from '../../utils/property-view';
import { mortgageTilesPatch, redemptionsPatch } from './banking-dialog-fields';
import { TileCard } from './BankingTileCard';
import { actionLabel } from './game-page-helpers';
import type { BankingForm } from './useBankingDialog';

function useStreetNote() {
  const buildingLabel = useBuildingLabel();
  return (form: BankingForm, view: TileView) =>
    view.mortgaged
      ? form.t('propertyMortgaged')
      : (buildingLabel(view.houses) ?? form.t('buildingNone'));
}

/** The wallet's own tiles; each opens what can be done with it. */
export function StreetList({ form }: { form: BankingForm }) {
  const note = useStreetNote();
  const { t, inputs, d, handlers } = form;
  const own = cardsOwnedBy(d.views, [inputs.player.id]);
  if (own.length === 0) return <FieldHint>{t('tilePickerEmpty')}</FieldHint>;
  return (
    <div className="grid gap-[8px] md:grid-cols-2">
      {own.map((view) => (
        <TileCard
          key={view.tile.id}
          color={propertyGroupColors[view.tile.group]}
          name={view.tile.name}
          note={note(form, view)}
          onSelect={() => handlers.openStreet(view.tile.id)}
        />
      ))}
    </div>
  );
}

/** What this tile allows right now, each with what it moves. */
function streetItems(form: BankingForm, view: TileView): WalletMenuItem[] {
  const { t, money, inputs, d, items, handlers } = form;
  const { board, views } = d;
  if (board === null) return [];
  const playerId = inputs.player.id;
  const id = view.tile.id;
  const has = (tiles: readonly TileView[]) => tiles.some((item) => item.tile.id === id);
  const result: WalletMenuItem[] = [];

  const building = (
    mode: 'BUILD' | 'SELL',
    key: string,
    label: string,
    levels: Record<string, number>,
  ) => {
    const preview = previewBuildings(board, views, playerId, levels, mode);
    if (!preview.ok) return;
    const build = mode === 'BUILD';
    result.push({
      key,
      label,
      detail: `${build ? '−' : '+'}${money(preview.amount)}`,
      tone: build ? 'expense' : 'income',
      disabled: build && preview.amount > form.funds.available,
      onSelect: () =>
        handlers.streetAction(build ? 'PROPERTY_BUILD' : 'PROPERTY_SELL_BUILDING', {
          tileId: id,
          buildGroup: view.tile.group,
          buildLevels: levels,
        }),
    });
  };

  if (has(buildableTiles(board, views, playerId))) {
    building('BUILD', 'build', actionLabel('PROPERTY_BUILD', t), { [id]: view.houses + 1 });
    const whole = groupStreets(views, view.tile.group).map(
      (street) => [street.tile.id, street.houses + 1] as const,
    );
    if (whole.length > 1)
      building('BUILD', 'build-group', t('buildOnGroup'), Object.fromEntries(whole));
  }
  if (has(sellableTiles(board, views, playerId)))
    building('SELL', 'sell', actionLabel('PROPERTY_SELL_BUILDING', t), { [id]: view.houses - 1 });
  if (items.mortgage.some((item) => item.view.tile.id === id))
    result.push({
      key: 'mortgage',
      label: actionLabel('MORTGAGE', t),
      detail: `+${money(view.tile.mortgage)}`,
      tone: 'income',
      onSelect: () => handlers.streetAction('MORTGAGE', mortgageTilesPatch([id])),
    });
  const mortgage = items.tileMortgages.find((item) => item.tileId === id);
  if (mortgage !== undefined)
    result.push({
      key: 'redeem',
      label: actionLabel('MORTGAGE_REDEMPTION', t),
      detail: `−${money(redemptionCost(mortgage.mortgageValue))}`,
      tone: 'expense',
      disabled: redemptionCost(mortgage.mortgageValue) > form.funds.available,
      onSelect: () => handlers.streetAction('MORTGAGE_REDEMPTION', redemptionsPatch([mortgage])),
    });
  return result;
}

export function StreetActions({ form, view }: { form: BankingForm; view: TileView }) {
  const note = useStreetNote();
  return (
    <div className="grid gap-(--mb-space-3)">
      <p className="m-0 flex items-center gap-(--mb-space-3) font-semibold">
        <span
          aria-hidden="true"
          className="h-[12px] w-[40px] rounded-[6px]"
          style={{ background: propertyGroupColors[view.tile.group] }}
        />
        {note(form, view)}
      </p>
      <WalletMenuList items={streetItems(form, view)} />
    </div>
  );
}
