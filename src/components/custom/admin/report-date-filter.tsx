// @polsia:user-owned — shared UTC date controls for admin reports.

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function ReportDateFilter({
  start,
  end,
  onStartChange,
  onEndChange,
  onApply,
  onClear,
  busy,
}: {
  start: string;
  end: string;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
  onApply: () => void;
  onClear: () => void;
  busy: boolean;
}) {
  return (
    <form
      className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4"
      onSubmit={(event) => {
        event.preventDefault();
        onApply();
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor="report-start-date">Start date (UTC)</Label>
        <Input
          id="report-start-date"
          type="date"
          value={start}
          onChange={(event) => onStartChange(event.target.value)}
          disabled={busy}
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="report-end-date">End date (UTC)</Label>
        <Input
          id="report-end-date"
          type="date"
          value={end}
          onChange={(event) => onEndChange(event.target.value)}
          disabled={busy}
        />
      </div>
      <Button type="submit" disabled={busy || !start || !end}>
        Apply range
      </Button>
      <Button type="button" variant="ghost" onClick={onClear} disabled={busy || (!start && !end)}>
        Clear
      </Button>
    </form>
  );
}
