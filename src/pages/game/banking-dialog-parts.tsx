import { cx } from '../../components/ui/class-names';
import type { ReactNode } from 'react';
import { stepBodyClass } from './banking-dialog-styles';

export function StepBody({ children, column }: { children: ReactNode; column?: boolean }) {
  return (
    <div className={cx(stepBodyClass, column === true && 'flex flex-col *:shrink-0')}>
      {children}
    </div>
  );
}
