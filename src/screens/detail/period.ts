export const periodLabel = (p: number) => (p >= 1 && p <= 4 ? ['1st', '2nd', '3rd', '4th'][p - 1] + ' quarter' : p === 5 ? 'Overtime' : p > 5 ? `${p - 4}OT` : '');
