const ON_LIGHT: Record<string, string> = {
  GET: "text-method-get",
  POST: "text-method-post",
  PUT: "text-method-put",
  PATCH: "text-method-patch",
  DELETE: "text-method-delete",
};

const ON_DARK: Record<string, string> = {
  GET: "text-method-get-dark",
  POST: "text-method-post-dark",
  PUT: "text-method-put-dark",
  PATCH: "text-method-patch-dark",
  DELETE: "text-method-delete-dark",
};

/** Text colour for an HTTP method. Use `onDark` on the cobalt frame or the night plane. */
export function methodTextClass(method: string, onDark = false): string {
  const table = onDark ? ON_DARK : ON_LIGHT;
  return table[method.toUpperCase()] ?? (onDark ? "text-chrome-muted" : "text-muted-foreground");
}
