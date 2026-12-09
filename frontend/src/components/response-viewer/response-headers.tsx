import { CopyButton } from "@/components/shared/copy-button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { StringMap } from "@/types/api";

export function ResponseHeaders({ headers }: { headers: StringMap }) {
  const entries = Object.entries(headers).sort(([a], [b]) => a.localeCompare(b));

  if (entries.length === 0) {
    return <p className="p-2 text-sm text-band-secondary">The response has no headers.</p>;
  }

  return (
    <Table className="text-band-foreground">
      <TableHeader>
        <TableRow className="border-band-border hover:bg-transparent">
          <TableHead className="w-1/3 font-mono text-[10px] tracking-[0.14em] text-band-secondary uppercase">
            Name
          </TableHead>
          <TableHead className="font-mono text-[10px] tracking-[0.14em] text-band-secondary uppercase">
            Value
          </TableHead>
          <TableHead className="w-8">
            <span className="sr-only">Copy</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map(([name, value]) => (
          <TableRow key={name} className="border-band-border hover:bg-band-surface/60">
            <TableCell className="align-top font-mono text-xs text-code-key">{name}</TableCell>
            <TableCell className="font-mono text-xs break-all whitespace-normal">{value}</TableCell>
            <TableCell className="align-top">
              <CopyButton
                text={value}
                label={`Copy ${name}`}
                className="text-band-secondary hover:bg-band-surface hover:text-band-foreground"
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
