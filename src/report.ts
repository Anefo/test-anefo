export type Check = { name: string; ok: boolean; detail: string };

/** Runs one check. A thrown error is a failed check, not a crashed app. */
export function runCheck(name: string, check: () => string): Check {
  try {
    return { name, ok: true, detail: check() };
  } catch (error) {
    return { name, ok: false, detail: String(error) };
  }
}

export function expectEqual(actual: unknown, expected: unknown): string {
  if (actual !== expected) {
    throw new Error(`expected ${expected}, got ${actual}`);
  }
  return String(actual);
}

/** One line that scripts can look for in the device log. */
export function toLogLine(environment: string, checks: Check[]): string {
  const failed = checks.filter(check => !check.ok);
  return `ANEFO_TESTBED_RESULT ${JSON.stringify({
    status: failed.length === 0 ? 'pass' : 'fail',
    environment,
    passed: checks.length - failed.length,
    failed,
  })}`;
}
