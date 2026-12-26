import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { WalletMenu, WalletMenuList } from './WalletMenu';

const item = (key: string) => ({ key, label: key, onSelect: vi.fn() });

describe('WalletMenu', () => {
  it('stretches the last tile of an odd set across the row', () => {
    render(<WalletMenu primary={['one', 'two', 'three'].map(item)} entries={[]} />);
    expect(screen.getByRole('button', { name: 'three' })).toHaveClass('col-span-2', 'text-center');
    expect(screen.getByRole('button', { name: 'one' })).not.toHaveClass('col-span-2');
  });

  it('keeps the two ways of passing GO side by side under an odd set', () => {
    render(
      <WalletMenu
        primary={['rent', 'pay', 'bank', 'PASS_GO', 'PASS_GO_EXACT'].map(item)}
        entries={[]}
      />,
    );
    expect(screen.getByRole('button', { name: 'bank' })).toHaveClass('col-span-2');
    expect(screen.getByRole('button', { name: 'PASS_GO' })).not.toHaveClass('col-span-2');
    expect(screen.getByRole('button', { name: 'PASS_GO_EXACT' })).not.toHaveClass('col-span-2');
  });

  it('draws the submenu icons as line SVGs, not emoji', () => {
    render(
      <WalletMenu primary={[]} entries={[{ ...item('Property'), icon: 'property' as const }]} />,
    );
    const tile = screen.getByRole('button', { name: 'Property' });
    expect(tile.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    expect(tile.textContent).toBe('Property');
  });

  it('marks money leaving the wallet red and money coming in green', () => {
    render(
      <WalletMenuList
        items={[
          { ...item('pay'), tone: 'expense' },
          { ...item('collect'), tone: 'income' },
          item('trade'),
        ]}
      />,
    );
    expect(screen.getByRole('button', { name: 'pay' })).toHaveClass('text-danger!');
    expect(screen.getByRole('button', { name: 'collect' })).toHaveClass('text-status-text!');
    const neutral = screen.getByRole('button', { name: 'trade' });
    expect(neutral).not.toHaveClass('text-danger!');
    expect(neutral).not.toHaveClass('text-status-text!');
  });
});
