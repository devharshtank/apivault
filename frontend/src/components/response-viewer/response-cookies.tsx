import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { StringMap } from "@/types/api";

export interface ParsedCookie {
  name: string;
  value: string;
  attributes: string;
}

/**
 * The backend returns headers as a single map, so repeated Set-Cookie headers
 * arrive joined with ", ". Split only where a new "name=" starts, so commas
 * inside Expires dates are left alone.
 */
export function parseCookies(headers: StringMap): ParsedCookie[] {
  const raw = headers["set-cookie"];
  if (!raw) return [];
  return raw
    .split(/,(?=\s*[^;,=\s]+=)/)
    .map((cookie) => cookie.trim())
    .filter(Boolean)
    .map((cookie) => {
      const [pair, ...attributes] = cookie.split(";");
      const separator = pair.indexOf("=");
      return {
        name: separator === -1 ? pair : pair.slice(0, separator),
        value: separator === -1 ? "" : pair.slice(separator + 1),
        attributes: attributes.map((attribute) => attribute.trim()).join("; "),
      };
    });
}

export function ResponseCookies({ cookies }: { cookies: ParsedCookie[] }) {
  if (cookies.length === 0) {
    return <p className="p-2 text-sm text-band-secondary">This response did not set any cookies.</p>;
  }

  return (
    <Table className="text-band-foreground">
      <TableHeader>
        <TableRow className="border-band-border hover:bg-transparent">
          {["Name", "Value", "Attributes"].map((heading) => (
            <TableHead
              key={heading}
              className="font-mono text-[10px] tracking-[0.14em] text-band-secondary uppercase"
            >
              {heading}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {cookies.map((cookie, index) => (
          <TableRow key={`${cookie.name}-${index}`} className="border-band-border hover:bg-band-surface/60">
            <TableCell className="align-top font-mono text-xs text-code-key">{cookie.name}</TableCell>
            <TableCell className="font-mono text-xs break-all whitespace-normal">{cookie.value}</TableCell>
            <TableCell className="font-mono text-xs break-all whitespace-normal text-band-secondary">
              {cookie.attributes || "—"}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
