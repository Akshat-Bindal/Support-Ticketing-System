import { pretty } from '../constants';

export default function Badge({ kind, value }: { kind: 'status' | 'priority'; value: string }) {
  return <span className={`badge ${kind}-${value}`}>{pretty(value)}</span>;
}
