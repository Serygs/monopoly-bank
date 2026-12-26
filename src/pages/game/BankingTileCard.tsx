import { walletTileClass } from '../../components/game/WalletMenu';
import { Button } from '../../components/ui';
import { cx } from '../../components/ui/class-names';

/** One board tile as a tap target: the group colour and the name are how it is found. */
export function TileCard({
  color,
  name,
  note,
  value,
  groupId,
  onSelect,
}: {
  color: string;
  name: string;
  note: string;
  value?: string;
  groupId?: string;
  onSelect: () => void;
}) {
  return (
    <Button
      variant="secondary"
      data-group={groupId}
      className={cx(
        walletTileClass,
        'min-h-[52px]! w-full justify-start gap-(--mb-space-3) py-[6px]',
      )}
      onClick={onSelect}
    >
      <span
        aria-hidden="true"
        className="w-[8px] flex-none self-stretch rounded-[4px]"
        style={{ background: color }}
      />
      <span className="grid min-w-0 gap-[2px] text-left">
        <span>{name}</span>
        <span className="text-small font-normal text-secondary">{note}</span>
      </span>
      {value !== undefined && (
        <strong className="ml-auto whitespace-nowrap tabular-nums">{value}</strong>
      )}
    </Button>
  );
}
