// Lets whatever else the machine is doing go before a check that works for minutes. A sandbox may forbid it, and the check
// then runs as it is.

import { setPriority } from 'node:os';

export function gently(): void {
  try {
    setPriority(15);
  } catch {
    // Not ours to change here.
  }
}
