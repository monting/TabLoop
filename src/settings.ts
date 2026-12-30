import type { Settings } from './types';

export const MAX_TABS_KEY = 'maxTabs';

export const DEFAULT_SETTINGS: Settings = {
  maxTabs: 30,
  limitScope: 'global',
  limitBehavior: 'focus',
  oldestDefinition: 'lru',
  excludePinned: true,
  enableStash: true,
  syncStash: true,
  skipResurfaceDomains: [],
  priorityResurfaceDomains: [],
  resurfaceCooldown: 5,
};

/**
 * Load settings from storage. `maxTabs` is kept local to each device in
 * `chrome.storage.local` (falling back to any legacy synced value until migrated);
 * all other settings are synced via `chrome.storage.sync`.
 */
export async function loadSettings(): Promise<Settings> {
  const [syncData, localData] = await Promise.all([
    chrome.storage.sync.get('settings'),
    chrome.storage.local.get(MAX_TABS_KEY),
  ]);
  const synced = syncData.settings as Partial<Settings> | undefined;
  const localMaxTabs = localData[MAX_TABS_KEY] as number | undefined;
  const merged: Settings = { ...DEFAULT_SETTINGS, ...synced };
  if (typeof localMaxTabs === 'number' && Number.isFinite(localMaxTabs)) {
    merged.maxTabs = localMaxTabs;
  }
  return merged;
}

/** Save settings to storage, keeping `maxTabs` strictly local and never synced. */
export async function saveSettings(settings: Settings): Promise<void> {
  const { maxTabs, ...syncedSettings } = settings;
  await Promise.all([
    chrome.storage.sync.set({ settings: syncedSettings }),
    chrome.storage.local.set({ [MAX_TABS_KEY]: maxTabs }),
  ]);
}

/**
 * Copy a legacy synced `maxTabs` value into local storage if this device does
 * not have a local value yet. Keeps existing users' limits intact when `maxTabs`
 * is subsequently stripped from `chrome.storage.sync`.
 */
export async function migrateMaxTabsToLocal(): Promise<void> {
  const [syncData, localData] = await Promise.all([
    chrome.storage.sync.get('settings'),
    chrome.storage.local.get(MAX_TABS_KEY),
  ]);
  const synced = syncData.settings as Partial<Settings> | undefined;
  const localMaxTabs = localData[MAX_TABS_KEY] as number | undefined;
  if (
    typeof localMaxTabs !== 'number' &&
    typeof synced?.maxTabs === 'number' &&
    Number.isFinite(synced.maxTabs)
  ) {
    await chrome.storage.local.set({ [MAX_TABS_KEY]: synced.maxTabs });
  }
}
