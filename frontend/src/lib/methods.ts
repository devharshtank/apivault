const METHOD_TEXT: Record<string, string> = {
  GET: "text-method-get",
  POST: "text-method-post",
  PUT: "text-method-put",
  PATCH: "text-method-patch",
  DELETE: "text-method-delete",
};

export function methodTextClass(method: string): string {
  return METHOD_TEXT[method.toUpperCase()] ?? "text-secondary";
}
