// Money utilities: all amounts are integers (minor units). For XAF/XOF we use whole francs.

export function toMinorUnits(amount, currency = 'XAF') {
  if (currency === 'XAF' || currency === 'XOF') {
    return Math.round(Number(amount));
  }
  return Math.round(Number(amount) * 100);
}

export function fromMinorUnits(amountInt, currency = 'XAF') {
  if (currency === 'XAF' || currency === 'XOF') {
    return Number(amountInt);
  }
  return Number(amountInt) / 100.0;
}


