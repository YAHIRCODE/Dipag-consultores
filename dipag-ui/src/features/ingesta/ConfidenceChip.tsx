import { Gauge } from 'lucide-react';
import { Badge, type Tone } from '../../components/ui/Badge';

export function confidenceTone(pct: number): Tone {
  if (pct >= 80) return 'emerald';
  if (pct >= 50) return 'amber';
  return 'rose';
}

export function ConfidenceChip({ value }: { value: number }) {
  return (
    <Badge tone={confidenceTone(value)}>
      <Gauge className="h-3 w-3" aria-hidden="true" />
      <span className="tabular-nums">{value}%</span> Confianza
    </Badge>
  );
}
