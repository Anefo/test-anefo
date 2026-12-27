import { expectEqual, runCheck, toLogLine } from '../src/report';

test('a check that throws is reported as failed', () => {
  const check = runCheck('sum', () => expectEqual(1 + 1, 3));

  expect(check).toEqual({
    name: 'sum',
    ok: false,
    detail: 'Error: expected 3, got 2',
  });
});

test('the log line says pass only when every check passed', () => {
  const pass = runCheck('good', () => 'fine');
  const fail = runCheck('bad', () => expectEqual(1, 2));

  expect(toLogLine('staging', [pass])).toBe(
    'ANEFO_TESTBED_RESULT {"status":"pass","environment":"staging","passed":1,"failed":[]}',
  );
  expect(toLogLine('staging', [pass, fail])).toContain('"status":"fail"');
});
