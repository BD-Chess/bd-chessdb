// Player-facing copy only. Internal tool codes never appear in the conversation.
export function gameGuideError(code, english = false) {
  const messages = english ? {
    GAME_NOT_OPEN: 'This game is currently open to its owner.',
    CLOUD_LOCKED: 'Claude and GPT require the separate game unlock password.',
    INVALID_PASSWORD: 'Incorrect password.',
    OWNER_TAKEOVER: 'OMEN GPU is currently reserved for an active research session. You can continue reading without an agent or switch to unlocked Claude/GPT.',
    GPU_MAINTENANCE: 'OMEN GPU is currently in a scheduled research window. You can continue reading without an agent or try again shortly.',
    GPU_BUSY: 'AI8-Cvetka is briefly busy. Your message is still in the writing box — please try again in a moment.',
    CVETKA_OFFLINE: 'AI8-Cvetka is temporarily unreachable. You can continue reading without an agent or try again shortly.',
    MONTHLY_LIMIT: 'The monthly allowance has been used.',
    RATE_LIMITED: 'The guide needs a short break.',
    TIMEOUT: 'The reply took too long.',
    AUTH_REQUIRED: 'Please sign in again.',
    REFRESH_REQUIRED: 'Refresh the page to continue.',
    TOOL_LIMIT: 'The guide paused. Your message is still in the writing box.',
    OPEN_STEP_REQUIRED: 'The next step has not appeared yet. Your message is still in the writing box.'
  } : {
    GAME_NOT_OPEN: 'Igra je odprta samo lastniku.',
    CLOUD_LOCKED: 'Claude in GPT sta zaklenjena z ločenim geslom igre.',
    INVALID_PASSWORD: 'Geslo ni pravilno.',
    OWNER_TAKEOVER: 'OMEN GPU je trenutno rezerviran za raziskovalno sejo. Lahko nadaljuješ branje brez agenta ali preklopiš na odklenjena Claude/GPT.',
    GPU_MAINTENANCE: 'OMEN GPU trenutno izvaja načrtovani preizkus. Lahko nadaljuješ branje brez agenta ali poskusiš čez nekaj minut.',
    GPU_BUSY: 'AI8-Cvetka je za trenutek zasedena. Tvoje sporočilo je ostalo v polju — poskusi čez nekaj sekund.',
    CVETKA_OFFLINE: 'AI8-Cvetka trenutno ni dosegljiva. Lahko nadaljuješ branje brez agenta ali poskusiš čez trenutek.',
    MONTHLY_LIMIT: 'Mesečni proračun je porabljen.',
    RATE_LIMITED: 'Vodnik potrebuje kratek premor.',
    TIMEOUT: 'Odgovor je trajal predolgo.',
    AUTH_REQUIRED: 'Ponovno se prijavi.',
    REFRESH_REQUIRED: 'Osveži stran za nadaljevanje igre.',
    TOOL_LIMIT: 'Vodnik se je ustavil. Tvoje sporočilo je ostalo v polju.',
    OPEN_STEP_REQUIRED: 'Naslednji korak se še ni prikazal. Tvoje sporočilo je ostalo v polju.'
  };
  return messages[code] || (english ? 'The reply is incomplete. Your message is still in the writing box.' : 'Odgovor ni dokončan. Tvoje sporočilo je ostalo v polju.');
}
