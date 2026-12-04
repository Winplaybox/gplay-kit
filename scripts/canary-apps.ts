/** Stable apps used for fixtures and the daily live canary. */
export const CANARY_APPS = [
  { appId: 'com.google.android.apps.translate', name: 'translate', country: 'us', lang: 'en' },
  { appId: 'com.whatsapp', name: 'whatsapp', country: 'us', lang: 'en' },
  { appId: 'com.spotify.music', name: 'spotify', country: 'us', lang: 'en' },
  { appId: 'com.supercell.clashofclans', name: 'clash-of-clans', country: 'us', lang: 'en' },
  { appId: 'com.mojang.minecraftpe', name: 'minecraft-paid', country: 'us', lang: 'en' },
  { appId: 'com.phonepe.app', name: 'phonepe-in', country: 'in', lang: 'hi' },
] as const;

export const CANARY_SEARCH_TERMS = ['panda', 'photo editor'] as const;
