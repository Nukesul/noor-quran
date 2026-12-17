/** A short text about a crash, for the person to send by any messenger. */
export function errorReport(
  error: unknown,
  context: { build: number | null; platform: string; screen: string },
): string {
  const message = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error && error.stack ? error.stack.split('\n').slice(1, 11) : [];
  return [
    `Noor Quran · build ${context.build ?? '?'} · ${context.platform}`,
    `screen: ${context.screen}`,
    `time: ${new Date().toISOString()}`,
    '',
    message,
    ...stack.map((line) => line.trim()),
  ].join('\n');
}
