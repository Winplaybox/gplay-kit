import { GplayError, ParseError } from '../src/errors';

export function formatFailure(method: string, subject: string, err: unknown): string {
  const lines = [`### \`${method}\` failed for \`${subject}\``];
  if (err instanceof ParseError) {
    lines.push(
      `- Field: \`${err.field}\``,
      `- Path: \`${JSON.stringify(err.path)}\``,
      '- Likely cause: Google Play changed its page layout. Re-record fixtures (`record-fixtures` workflow), then adjust `src/mappings/' + method + '.ts`.',
    );
  } else if (err instanceof GplayError) {
    lines.push(`- Code: \`${err.code}\``, `- Message: ${err.message}`);
  } else {
    lines.push(`- Message: ${(err as Error)?.message ?? String(err)}`);
  }
  return lines.join('\n');
}
