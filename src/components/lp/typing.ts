// Shared IME timing in milliseconds, including the pause before conversion.
export const typing = {
  key: (input: string) => /[a-z]$/.test(input) ? 64 : 48,
  conversion: 85,
  selection: 125,
  pause: 160,
};
