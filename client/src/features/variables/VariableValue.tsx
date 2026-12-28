import { Copy, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { IconButton } from '../../components/Button';
import { useToast } from '../../components/Toaster';
import type { Variable } from '../../types';

// Fixed length, so the placeholder does not give away the length of the value.
const CONCEALED = '••••••••••••';

export function VariableValue({ variable, reveal = false }: { variable: Variable; reveal?: boolean }) {
  const [revealOverride, setRevealOverride] = useState<boolean | null>(null);
  const toast = useToast();
  const { key, value } = variable;

  if (value === null) return <span className="value__empty">Hidden by GitLab</span>;
  if (value === '') return <span className="value__empty">Empty</span>;
  const isRevealed = revealOverride ?? reveal;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast(`${key} copied`);
    } catch {
      toast('The browser blocked copying. Reveal the value and copy it by hand.', 'danger');
    }
  };

  return (
    <div className="value">
      <code className={isRevealed || reveal ? 'value__text' : 'value__text value__text--concealed'}>
        {isRevealed || reveal ? value : CONCEALED}
      </code>
      <IconButton
        icon={isRevealed || reveal ? EyeOff : Eye}
        label={`${isRevealed || reveal ? 'Conceal' : 'Reveal'} value of ${key}`}
        onClick={() => setRevealOverride(!isRevealed)}
      />
      <IconButton icon={Copy} label={`Copy value of ${key}`} onClick={copy} />
    </div>
  );
}
