const results = [];

export function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, message: error && error.message ? error.message : String(error) });
  }
}

export async function testAsync(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, message: error && error.message ? error.message : String(error) });
  }
}

export function assert(condition, message) {
  if (!condition) throw new Error(message || 'assertion failed');
}

export function equal(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message || 'equal'}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

export function notEqual(actual, expected, message) {
  if (actual === expected) {
    throw new Error(`${message || 'notEqual'}: value is ${String(expected)}`);
  }
}

export function close(actual, expected, tolerance, message) {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(`${message || 'close'}: expected ${expected} +/- ${tolerance}, got ${actual}`);
  }
}

export function deepEqual(actual, expected, message) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${message || 'deepEqual'}: expected ${right}, got ${left}`);
  }
}

export function report(target) {
  const passed = results.filter((item) => item.ok).length;
  const failed = results.length - passed;
  const host = typeof target === 'string' ? document.getElementById(target) : target;
  if (host) {
    host.setAttribute('data-pass', String(passed));
    host.setAttribute('data-fail', String(failed));
    host.setAttribute('data-total', String(results.length));
    host.textContent = `${passed} passed, ${failed} failed`;
    const list = document.createElement('ol');
    list.className = 'results';
    for (const item of results) {
      const row = document.createElement('li');
      row.className = item.ok ? 'ok' : 'fail';
      row.textContent = item.ok ? item.name : `${item.name}: ${item.message}`;
      list.appendChild(row);
    }
    host.appendChild(list);
  }
  for (const item of results) {
    if (!item.ok) console.error(`FAIL ${item.name}: ${item.message}`);
  }
  console.log(`TESTS ${passed} passed, ${failed} failed`);
  return { passed, failed, results };
}

export function getResults() {
  return results;
}
