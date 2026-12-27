export type TabId =
  | 'sholat'
  | 'quran'
  | 'kalender'
  | 'panduan'
  | 'kiblat'
  | 'kajian';

export type PrayerKey =
  | 'Imsak'
  | 'Fajr'
  | 'Sunrise'
  | 'Dhuha'
  | 'Dhuhr'
  | 'Asr'
  | 'Maghrib'
  | 'Isha';

export type WajibPrayerKey = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
export type SunnahIbadahKey = 'dhuha' | 'tahajud' | 'rawatib' | 'sedekah';
export type AdzanSlotTarget = 'regular' | 'subuh';
export type WidgetThemeMode = 'emerald' | 'dark' | 'glass' | 'dynamic';
export type WidgetStylePreset =
  | '4x3'
  | '4x1'
  | 'timeline'
  | 'horizon'
  | 'asmaul'
  | 'streak'
  | 'wisdom'
  | 'ramadhan'
  | 'qibla'
  | 'quick'
  | 'family'
  | 'khatam';
export type WidgetFontScale = 'normal' | 'large' | 'xlarge';
export type RegionalLanguage = 'id' | 'jw' | 'su' | 'ms' | 'bnj' | 'bug';
export type IqamahOffsets = Record<WajibPrayerKey, number>;
export type SpeechRateOption = 0.8 | 1 | 1.2;
export interface FamilyCityConfig {
  name: string;
  lat: number;
  lon: number;
  timezoneLabel: string;
  timings?: PrayerTimings;
}
export interface AutoBackupConfig {
  enabled: boolean;
  intervalDays: 1 | 7 | 30;
  lastAutoBackupAt: number;
}
export interface AutoBackupSnapshot {
  id: string;
  createdAt: number;
  sizeBytes: number;
  json: string;
}
export interface WidgetDisplayPrefs {
  opacity: number;
  fontScale: WidgetFontScale;
  showWeather: boolean;
  showPasaran: boolean;
  highContrast?: boolean;
  regionalLanguage?: RegionalLanguage;
  speechRate?: SpeechRateOption;
}
export type WisdomFilterMode = 'all' | 'ayat' | 'hadits';
export type WisdomIntervalHours = 1 | 3 | 6 | 24;
export type WisdomThemeMode = 'emerald' | 'dark' | 'light';
export type LockscreenWallpaperScene =
  | 'auto'
  | 'sunset'
  | 'night'
  | 'dawn'
  | 'emerald'
  | 'ramadhan'
  | 'oled';
export type LockscreenWallpaperLayout = 'centered' | 'left';
export type LockscreenWallpaperTarget = 'lock' | 'both';
export type LockscreenSafeZonePreset = 'default' | 'samsung' | 'xiaomi' | 'pixel';
export type PrayerSoundChoice = 'default' | 'adzan_file' | 'chime' | 'silent';
export type PrayerSoundOverrides = Partial<Record<WajibPrayerKey, PrayerSoundChoice>>;
export type AppFontScale = 'normal' | 'large' | 'xlarge';
export type AppAccentTheme = 'emerald' | 'gold' | 'indigo';
export type ArabFontChoice = 'amiri' | 'scheherazade';
export type ArabSpacingChoice = 'normal' | 'relaxed' | 'loose';
export type PrayerTimeOffsets = Partial<Record<PrayerKey, number>>;
export type TasbihSoundStyle = 'wood' | 'bell' | 'soft';

export interface LockscreenWisdomConfig {
  enabled: boolean;
  filter: WisdomFilterMode;
  intervalHours: WisdomIntervalHours;
  offset: number;
  theme: WisdomThemeMode;
  quietHoursEnabled?: boolean;
  quietStartHour?: number;
  quietEndHour?: number;
  interactiveActions?: boolean;
  smartwatchCompact?: boolean;
}

export interface LockscreenWallpaperConfig {
  enabled: boolean;
  scene: LockscreenWallpaperScene;
  showWisdom: boolean;
  showSchedule: boolean;
  showSunnahStrip: boolean;
  showLocationBadge?: boolean;
  showRamadhanBadge?: boolean;
  layoutStyle?: LockscreenWallpaperLayout;
  applyTarget?: LockscreenWallpaperTarget;
  autoRestore?: boolean;
  safeZonePreset?: LockscreenSafeZonePreset;
  showTomorrowAfterIsha?: boolean;
  weatherAdaptive?: boolean;
  personalNote?: string;
  slideshowEnabled?: boolean;
  lowBatteryGuard?: boolean;
  nightDimEnabled?: boolean;
  seasonalThemeEnabled?: boolean;
  overlayDim: number;
}

export interface LockscreenWallpaperStatus {
  enabled: boolean;
  applyTarget: LockscreenWallpaperTarget;
  autoRestore: boolean;
  status: 'idle' | 'applied' | 'restored' | 'blocked' | 'error';
  error: string;
  appliedAt: number;
  restoreCount: number;
  lastLockId: number;
  hasRenderedBackup: boolean;
  lastRestoreTestAt?: number;
  lastRestoreTestOk?: boolean;
  lastRestoreTestDetail?: string;
}

export type PrayerTimings = Record<PrayerKey, string>;

export interface SavedLocation {
  mode: 'kemenag' | 'coords';
  cityId?: string;
  lat: number | null;
  lon: number | null;
  name: string;
  isApprox?: boolean;
}

export interface FavoriteCityPreset {
  id: string;
  label: string;
  location: SavedLocation;
}

export interface QadhaPuasaTracker {
  remaining: number;
  completed: number;
  updatedAt: number;
}

export interface NextPrayerInfo {
  key: WajibPrayerKey;
  label: string;
  timeStr: string;
  isTomorrow: boolean;
  countdown: string;
  remainingSeconds: number;
  progressPercent: number;
  prevLabel: string;
  prevTimeStr: string;
}

export interface HijriDateInfo {
  year: number;
  month: number;
  day: number;
  monthName: string;
}

export interface HolidayInfo {
  name: string;
  type: 'libur' | 'cuti';
}

export interface FastingStatusItem {
  label: string;
  type: 'sunnah' | 'bidh' | 'wajib' | 'haram';
}

export interface SurahSummary {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  tempatTurun: string;
  arti: string;
}

export interface AyahItem {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  audio: Record<string, string>;
}

export interface SurahDetail extends SurahSummary {
  ayat: AyahItem[];
  suratSebelumnya?: { nomor: number; namaLatin: string } | false;
  suratSelanjutnya?: { nomor: number; namaLatin: string } | false;
}

export interface LastReadItem {
  nomor: number;
  namaLatin: string;
  ayat: number;
}

export interface FavoriteAyatItem {
  nomor: number;
  namaLatin: string;
  ayat: number;
  snippet?: string;
  note?: string;
  savedAt: number;
}

export interface ExtraReminderSettings {
  sunriseWarning: boolean;
  dhuhaReminder: boolean;
  tahajudReminder: boolean;
  dzikirPagiPetang: boolean;
  fastingH1Reminder: boolean;
  mustajabReminder: boolean;
  quranDailyReminder?: boolean;
  autoSilentPrayer?: boolean;
  autoSilentMinutes?: 15 | 20;
  adzanFadeIn?: boolean;
  endingWarningMinutes?: 0 | 15 | 20;
  fridaySpecialReminder?: boolean;
  weeklyReviewReminder?: boolean;
}

export interface HomeDomicileLocation {
  lat: number;
  lon: number;
  name: string;
  updatedAt: number;
}

export interface SedekahLogEntry {
  id: string;
  dateKey: string;
  type: 'subuh' | 'jumat' | 'infaq' | 'wakaf';
  amount: number;
  note: string;
}

export interface AmanahDebtEntry {
  id: string;
  direction: 'hutang' | 'piutang' | 'amanah';
  person: string;
  amount: number;
  note: string;
  dueDate?: string;
  settled: boolean;
  createdAt: number;
}

export interface SedekahAmanahStore {
  monthlyTarget: number;
  sedekahLogs: SedekahLogEntry[];
  amanahList: AmanahDebtEntry[];
}

export interface FridayChecklistState {
  dateKey: string;
  doneIds: string[];
}

export type QadhaSholatCounts = Record<WajibPrayerKey, number>;

export interface RawatibDailyState {
  dateKey: string;
  slotsDone: Record<string, boolean>;
}

export interface NightRoutineState {
  dateKey: string;
  doneIds: string[];
  qulCounts: Record<string, number>;
  tasbihFatimah: number;
}

export interface FavoriteMosqueEntry {
  id: string;
  name: string;
  address: string;
  iqomahMinutes: Record<WajibPrayerKey, number>;
  facilities: string[];
  kajianNote: string;
}

export interface TahfidzItem {
  id: string;
  surahNum: number;
  surahName: string;
  startAyat: number;
  endAyat: number;
  status: 'learning' | 'mutqin';
  lastReviewedAt: number;
  nextReviewAt: number;
  reviewCount: number;
}

export interface TvChannel {
  id: string;
  name: string;
  cat: 'haramain' | 'indonesia' | 'global';
  badge: string;
  sub: string;
  hls: string[];
  ytId?: string;
  watchUrl: string;
}

export interface SavedKajianVideo {
  title: string;
  url: string;
}

export interface ActiveStreamSource {
  type: 'hls' | 'yt';
  url?: string;
  ytId?: string;
  listId?: string;
  title: string;
  liveBadge: boolean;
  channelObj?: TvChannel | null;
  serverIdx?: number;
}

export interface PushNotificationEntry {
  id: string;
  title: string;
  body: string;
  category: 'adzan' | 'pre-adzan' | 'puasa' | 'kajian' | 'system';
  timestamp: number;
  read: boolean;
}

export interface DailyIbadahState {
  dateKey: string;
  prayersDone: Record<WajibPrayerKey, boolean>;
  sunnahDone: Record<SunnahIbadahKey, boolean>;
  dzikirToday: number;
  quranReadToday: number;
}

export interface IbadahHistoryEntry {
  dateKey: string;
  wajibCount: number;
  sunnahCount: number;
  dzikir: number;
  quranRead: number;
}

