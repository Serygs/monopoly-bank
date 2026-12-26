import type { ReactNode } from 'react';
import { Button } from '../ui';
import { cx } from '../ui/class-names';

export type WalletMenuIconName = 'property' | 'loans' | 'group' | 'fund';

/**
 * Which way the money moves for the wallet: `expense` (red) takes it out, `income` (green) brings
 * it in; an action that is neither (a trade, an auction) stays neutral.
 */
export type WalletMenuTone = 'expense' | 'income';

/** One wallet action. */
export interface WalletMenuItem {
  key: string;
  label: string;
  /** A second line under the label: the sum, or why it is unavailable. */
  detail?: string;
  tone?: WalletMenuTone;
  disabled?: boolean;
  onSelect: () => void;
}

/** A tile of the second block: opens a submenu, or does its one thing. */
export interface WalletMenuEntry extends WalletMenuItem {
  icon: WalletMenuIconName;
}

/** Line icons (20x20, current colour) for the second block. */
const iconPaths: Record<WalletMenuIconName, string> = {
  property: 'M3 9.5L10 4l7 5.5V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM8 17v-5h4v5',
  loans:
    'M2.5 6h15v8h-15zM5.5 6a2 2 0 0 1-2 2M14.5 6a2 2 0 0 0 2 2M5.5 14a2 2 0 0 0-2-2M14.5 14a2 2 0 0 1 2-2M10 8.25a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5z',
  group:
    'M7.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM2.5 16c0-2.5 2.2-4.5 5-4.5s5 2 5 4.5M13.5 9a2.2 2.2 0 1 0 0-4.4M14.5 11.6c1.7.4 3 1.9 3 4',
  fund: 'M4 3.5h12a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1zM8 15V6h3a2.5 2.5 0 0 1 0 5H8',
};

function Icon({ name }: { name: WalletMenuIconName }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}

export const walletTileClass =
  'min-h-16 rounded-control px-(--mb-space-4) py-[10px] text-button leading-[1.15] short-screen:min-h-[52px] short-screen:py-[6px]';
/*
 * The tone replaces the secondary button's border, fill and text in every style (the Classic and
 * Liquid Glass secondary colours are variant classes, so the tone needs `!` to win over them).
 * The label still says what the action does; colour only adds the direction of the money.
 */
const toneClasses: Record<WalletMenuTone, string> = {
  expense: 'border-danger-border! bg-danger-soft! text-danger!',
  income: 'border-status-border! bg-status-surface! text-status-text!',
};

function MenuTile({
  item,
  icon,
  wide = false,
}: {
  item: WalletMenuItem;
  icon?: WalletMenuIconName;
  wide?: boolean;
}) {
  return (
    <Button
      variant="secondary"
      className={cx(
        walletTileClass,
        item.tone !== undefined && toneClasses[item.tone],
        wide ? 'col-span-2 justify-center text-center' : 'justify-start text-left',
      )}
      disabled={item.disabled === true}
      onClick={item.onSelect}
    >
      {icon !== undefined && <Icon name={icon} />}
      {item.detail === undefined ? (
        item.label
      ) : (
        <span className="grid gap-[2px]">
          <span>{item.label}</span>
          <span className="text-small font-medium opacity-80">{item.detail}</span>
        </span>
      )}
    </Button>
  );
}

/** A submenu's actions, one per row. */
export function WalletMenuList({ items }: { items: readonly WalletMenuItem[] }) {
  return (
    <div className="grid gap-[10px] short-screen:gap-[8px]">
      {items.map((item) => (
        <MenuTile key={item.key} item={item} />
      ))}
    </div>
  );
}

export interface WalletMenuProps {
  /** The main tiles, in reading order. */
  primary: readonly WalletMenuItem[];
  /** The second block: submenus and the pot. */
  entries: readonly WalletMenuEntry[];
  /** Rendered under the tiles, e.g. hints, history and the danger zone. */
  children?: ReactNode;
}

/**
 * The wallet's first screen: the frequent actions, then the submenus. Red marks money leaving the
 * wallet, green money coming in; actions that move no money one way stay neutral.
 */
export function WalletMenu({ primary, entries, children }: WalletMenuProps) {
  // A tile that would be alone in its row takes the whole row. The two ways of passing GO are
  // always the last pair, so the odd one is the last of those before them.
  const goCount = primary.filter((item) => item.key.startsWith('PASS_GO')).length;
  const others = primary.length - goCount;
  const alone = (index: number) =>
    (others % 2 === 1 && index === others - 1) || (goCount === 1 && index === primary.length - 1);
  return (
    <div className="grid gap-(--mb-space-3) short-screen:gap-(--mb-space-2)">
      <div className="grid grid-cols-2 gap-[10px] short-screen:gap-[8px]">
        {primary.map((item, index) => (
          <MenuTile key={item.key} item={item} wide={alone(index)} />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-[10px] short-screen:gap-[8px]">
        {entries.map(({ icon, ...item }) => (
          <MenuTile key={item.key} item={item} icon={icon} />
        ))}
      </div>
      {children}
    </div>
  );
}
