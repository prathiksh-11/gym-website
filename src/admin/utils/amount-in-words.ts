const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

const UNITS: Array<[number, string]> = [
  [10000000, 'Crore'],
  [100000, 'Lakh'],
  [1000, 'Thousand'],
  [100, 'Hundred'],
];

/** 120000 → "One Lakh Twenty Thousand" */
export const amountInWords = (amount: number): string => {
  let rest = Math.round(amount);
  if (!Number.isFinite(rest) || rest <= 0) return 'Zero';
  const words: string[] = [];
  for (const [value, unit] of UNITS) {
    if (rest >= value) {
      words.push(amountInWords(Math.floor(rest / value)), unit);
      rest %= value;
    }
  }
  if (rest >= 20) {
    words.push(TENS[Math.floor(rest / 10)]);
    rest %= 10;
  }
  if (rest > 0) words.push(ONES[rest]);
  return words.join(' ');
};
