/**
 * Whom to call when a life or a person is in danger. A mobile phone reaches help
 * by 112 almost everywhere; where the country has a surer number, that one. The
 * country is guessed from the phone's time zone, so nothing has to be asked.
 *
 * Kyrgyzstan: 103 ambulance, 102 police. Japan: 119 and 110. Korea: 119 and 112.
 *
 * Pure and import-free, so tests can load it directly.
 */
const LOCAL: Record<string, { life: string; danger: string }> = {
  'Asia/Bishkek': { life: '103', danger: '102' },
  'Asia/Tokyo': { life: '119', danger: '110' },
  'Asia/Seoul': { life: '119', danger: '112' },
};

export function helpNumber(call: 'life' | 'danger', timeZone: string | undefined): string {
  return LOCAL[timeZone ?? '']?.[call] ?? '112';
}
