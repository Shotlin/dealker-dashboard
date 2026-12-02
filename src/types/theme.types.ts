/* ── Theme Types ─────────────────────────────── */

export interface TopBarTheme {
  backgroundColor: string
  textColor: string
}

export interface StoreSelectorTheme {
  backgroundColor: string
  activeChipColor: string
}

export interface CategoryTabsTheme {
  visible: boolean
  textColor: string
  indicatorColor: string
  /** Container background for the category tabs row.
   *  When absent (legacy themes), the preview falls back to searchZone.backgroundColor
   *  to match Flutter's current behavior where both regions share the same container color. */
  backgroundColor?: string
}

export interface SearchZoneTheme {
  backgroundColor: string
  waveColor: string
  searchHints: string[]
  promoBoxImageUrl: string | null
  /** Image-only "Mobile Sell" box next to the search bar. */
  sellBoxImageUrl?: string | null
  /** Where the legacy promo-box image goes when tapped (an in-app path or https URL). */
  promoBoxLink?: string | null
  /** Offer chips right of the search bar (replace the single promo box when present). */
  promoChips?: PromoChip[]
}

/** One tappable offer beside the search bar, e.g. "Apple devices · 50% off". */
export interface PromoChip {
  id: string
  title: string
  /** Second line, e.g. "Up to 50% off". */
  subtitle?: string
  /** Optional artwork; without it the chip is drawn from title + colours. */
  imageUrl?: string | null
  bgColor: string
  textColor: string
  /** In-app path (/categories/:id/products, /product/:id, /search?q=Apple) or https URL. */
  link: string
  /** Only show to customers within 5 km of a vendor that offers exchange. */
  nearbyExchangeOnly?: boolean
  active?: boolean
}

/**
 * Exact upload sizes for the two boxes right of the search bar (design px of
 * the 914-wide app reference x 4). Aspect ratios match the boxes in the app,
 * so an image of this size fills the box edge to edge with no crop.
 */
export const SEARCH_BOX_IMAGE_SPEC = {
  sell: { width: 668, height: 336, label: "668 × 336 px (167:84)" },
  promo: { width: 960, height: 336, label: "960 × 336 px (240:84)" },
} as const

export interface BannerAnimationTheme {
  lottieUrl: string | null
  backgroundGradient: [string, string]
  containerColor: string
}

export interface FeeStripTheme {
  imageUrl: string | null
  visible: boolean
}

export interface HeroTileTheme {
  title: string
  gradient: [string, string]
  badgeText: string
  badgeGradient: [string, string]
}

export interface MiniTileTheme {
  title: string
  gradient: [string, string]
  imageUrl: string | null
}

export interface SeasonalMosaicTheme {
  containerColor: string
  heroTile: HeroTileTheme
  miniTiles: MiniTileTheme[]
}

export interface BankOffersTheme {
  visible: boolean
  bannerImageUrls: string[]
}

/** Colours for the Dealkr home look. All optional; the app falls back to
 *  these defaults (the design's colours) for anything not set. */
export interface HomeLookTheme {
  canvasColor?: string
  avatarColor?: string
  storeTileColor?: string
  storeTileActiveColor?: string
  storeTileLabelColor?: string
  searchPillColor?: string
  searchPillTextColor?: string
  searchPillBorderColor?: string
  sellChipStartColor?: string
  sellChipEndColor?: string
  sellChipTextColor?: string
  heroFrameColor?: string
  heroDotColor?: string
  feeCardColor?: string
  feeCardTextColor?: string
  feeCardCheckColor?: string
  navBackgroundColor?: string
  navActiveColor?: string
  navLabelColor?: string
  repairPillColor?: string
  repairPillTextColor?: string
  /** Footer pill text (use a line break for two lines); empty hides the pill. */
  repairLabel?: string
  /** Picture used as the footer's repair button (empty = the app's bundled banner). */
  repairBannerUrl?: string
  productBoxColor?: string
  productBoxBorderColor?: string
  productTextColor?: string
  productBadgeColor?: string
  productStockColor?: string
  /** Store tab palettes 1-4 (by tab position). */
  storePalette1Background?: string
  storePalette1TabFill?: string
  storePalette1TabEdge?: string
  storePalette1Text?: string
  storePalette2Background?: string
  storePalette2TabFill?: string
  storePalette2TabEdge?: string
  storePalette2Text?: string
  storePalette3Background?: string
  storePalette3TabFill?: string
  storePalette3TabEdge?: string
  storePalette3Text?: string
  storePalette4Background?: string
  storePalette4TabFill?: string
  storePalette4TabEdge?: string
  storePalette4Text?: string
}

export const DEFAULT_HOME_LOOK: Required<Omit<HomeLookTheme, "canvasColor">> = {
  avatarColor: "#111111",
  storeTileColor: "#FFFFFF",
  storeTileActiveColor: "#FCE8B0",
  storeTileLabelColor: "#111111",
  searchPillColor: "#FFFFFF",
  searchPillTextColor: "#111111",
  searchPillBorderColor: "#222222",
  sellChipStartColor: "#FBE36B",
  sellChipEndColor: "#F6D23A",
  sellChipTextColor: "#111111",
  heroFrameColor: "#000000",
  heroDotColor: "#FFFFFF",
  feeCardColor: "#FFFFFF",
  feeCardTextColor: "#111111",
  feeCardCheckColor: "#111111",
  navBackgroundColor: "#FFFFFF",
  navActiveColor: "#F0245F",
  navLabelColor: "#1A1A1A",
  repairPillColor: "#FBE36B",
  repairPillTextColor: "#111111",
  repairLabel: "Repair\nMobile etc.",
  repairBannerUrl: "",
  productBoxColor: "#FFFFFF",
  productBoxBorderColor: "#EFE3B5",
  productTextColor: "#111111",
  productBadgeColor: "#1FB454",
  productStockColor: "#1FB454",
  storePalette1Background: "#0A0115",
  storePalette1TabFill: "#1C0442",
  storePalette1TabEdge: "#F2E8FF",
  storePalette1Text: "#FFFFFF",
  storePalette2Background: "#DFE8FE",
  storePalette2TabFill: "#E8F0FE",
  storePalette2TabEdge: "#505A7A",
  storePalette2Text: "#1B1E2B",
  storePalette3Background: "#FEFCF8",
  storePalette3TabFill: "#FCF6EC",
  storePalette3TabEdge: "#5A5552",
  storePalette3Text: "#2B2622",
  storePalette4Background: "#000000",
  storePalette4TabFill: "#02060C",
  storePalette4TabEdge: "#FFFFFF",
  storePalette4Text: "#FFFFFF",
}

export interface ThemeMeta {
  seasonLabel: string
  statusBarBrightness: "light" | "dark"
}

export interface ThemeSections {
  topBar: TopBarTheme
  storeSelector: StoreSelectorTheme
  categoryTabs: CategoryTabsTheme
  searchZone: SearchZoneTheme
  bannerAnimation: BannerAnimationTheme
  feeStrip: FeeStripTheme
  seasonalMosaic: SeasonalMosaicTheme
  bankOffers: BankOffersTheme
  homeLook?: HomeLookTheme
}

export interface ThemeData {
  sections: ThemeSections
  meta: ThemeMeta
}

export type ThemeStatus = "draft" | "active" | "scheduled" | "archived"
export type ABVariant = "A" | "B"
export type ThemeStoreKey = "mobile" | "mobile_part" | "accessories" | "electronics" | "repellents" | "marketplace" | "deals" | "brand_store" | "new_arrivals"

/** The four storefronts the theme builder manages (Marketplace was merged into Mobile). */
export const BUILDER_STORE_KEYS: ThemeStoreKey[] = ["mobile", "mobile_part", "accessories", "electronics"]
export type ThemeTabStatus = "active" | "archived"
/** B2C/B2B storefront split — one active theme per audience, per (tab, variant). */
export type ThemeAudience = "B2C" | "B2B"

export interface MerchSectionConfig {
  category_ids: string[]
  product_ids: string[]
  limit: number
}

export interface CategoryRailConfig {
  category_id: string
  product_ids: string[]
  limit: number
  title: string | null
}

export interface ThemeTabMerchConfig {
  seasonal_mosaic: MerchSectionConfig
  featured: MerchSectionConfig
  deals: MerchSectionConfig
  trending: MerchSectionConfig
  category_rails: CategoryRailConfig[]
}

export interface ThemeLinkSummary {
  id: string
  name: string
  status: ThemeStatus
  updated_at: string
}

export interface ThemeTab {
  id: string
  store_key: ThemeStoreKey
  key: string
  label: string
  image_url: string | null
  text_color: string | null
  sort_order: number
  status: ThemeTabStatus
  is_default: boolean
  merch_config: ThemeTabMerchConfig
  /** Which storefront's tab bar this tab belongs to — B2C and B2B each own
   *  a fully independent tab list (own rows, own ids); creating/archiving
   *  a tab under one audience never touches the other's tab bar. */
  audience: ThemeAudience
  archived_at: string | null
  created_at: string
  updated_at: string
  theme_a: ThemeLinkSummary | null
  theme_b: ThemeLinkSummary | null
}

export interface Theme {
  id: string
  name: string
  is_active: boolean
  theme_data: ThemeData
  tab_id: string | null
  tab_key: string | null
  tab_label: string | null
  tab_icon_url: string | null
  tab_order: number
  store_key: ThemeStoreKey | null
  tab_status: ThemeTabStatus | null
  status: ThemeStatus
  scheduled_at: string | null
  expires_at: string | null
  base_theme_id: string | null
  ab_variant: ABVariant
  ab_split_percent: number
  audience: ThemeAudience
  version: number
  etag: string | null
  created_at: string
  updated_at: string
}

export interface CreateThemePayload {
  name: string
  theme_data: ThemeData
  tab_id?: string | null
  tab_key?: string
  tab_label?: string
  tab_icon_url?: string
  tab_order?: number
  status?: ThemeStatus
  ab_variant?: ABVariant
  ab_split_percent?: number
  audience?: ThemeAudience
}

export interface UpdateThemePayload {
  name?: string
  theme_data?: ThemeData
  tab_id?: string | null
  tab_key?: string
  tab_label?: string
  tab_icon_url?: string
  tab_order?: number
  status?: ThemeStatus
  scheduled_at?: string | null
  expires_at?: string | null
  ab_variant?: ABVariant
  ab_split_percent?: number
  audience?: ThemeAudience
}

export interface ThemeVersion {
  id: string
  version: number
  created_by: string | null
  created_at: string
}

export interface ScheduleThemePayload {
  scheduled_at: string
}

export interface RollbackPayload {
  version_id: string
}

export interface ThemeTabFilters {
  store_key?: ThemeStoreKey
  status?: ThemeTabStatus
  audience?: ThemeAudience
}

export interface CreateThemeTabPayload {
  store_key: ThemeStoreKey
  key: string
  label: string
  image_url?: string | null
  text_color?: string | null
  sort_order?: number
  status?: ThemeTabStatus
  is_default?: boolean
  merch_config?: Partial<ThemeTabMerchConfig>
  /** Immutable after creation — a tab can't move between B2C and B2B. */
  audience?: ThemeAudience
}

export interface UpdateThemeTabPayload {
  store_key?: ThemeStoreKey
  key?: string
  label?: string
  image_url?: string | null
  text_color?: string | null
  sort_order?: number
  status?: ThemeTabStatus
  is_default?: boolean
  merch_config?: Partial<ThemeTabMerchConfig>
}

export const SECTION_TYPES = [
  "animated_banner",
  "fee_strip",
  "seasonal_mosaic",
  "round_category_icons",
  "category_product_grid",
  "product_carousel",
  "trending_products",
  "promo_carousel",
  "bank_offers",
  "custom_banner",
  "text_header",
  "arched_product_showcase",
  "spacer",
  "live_auction",
  "deal_of_day",
  "recent_recommended",
  "steal_deals",
  "collection_showcase",
  "brand_spotlight",
  "price_shop",
  "category_hub",
  "banner_rail",
  "top_brands",
  "price_sale",
  "oval_spotlight",
  "category_deals",
  "shops_nearby",
] as const

export type SectionType = typeof SECTION_TYPES[number]

export interface MerchBinding {
  category_ids: string[]
  product_ids: string[]
  tags?: string[]
  limit: number
  source: "category" | "tag" | "manual"
}

export interface SectionManifest {
  id: string
  tab_id: string
  tab_key?: string
  store_key?: ThemeStoreKey
  section_type: SectionType
  sort_order: number
  visible: boolean
  config: Record<string, unknown>
  merch_binding: MerchBinding | null
  /** Which storefront this section belongs to — each tab has an independent
   *  B2C and B2B section list, edited separately in the Section Builder. */
  audience: ThemeAudience
  created_at: string
  updated_at: string
}

export interface CreateSectionPayload {
  section_type: SectionType
  config?: Record<string, unknown>
  visible?: boolean
  merch_binding?: MerchBinding
  audience?: ThemeAudience
}

export interface UpdateSectionPayload {
  config?: Record<string, unknown>
  visible?: boolean
}

export interface ReorderSectionsPayload {
  order: string[]
}

export interface UpdateSectionMerchPayload {
  category_ids?: string[]
  product_ids?: string[]
  /** Products hidden from this section even if a category/feed would fill them. */
  exclude_ids?: string[]
  /** Filter + sort rules (price, discount, brand, rating…) — see ProductRules. */
  rules?: object | null
  /** Promo campaign (deal) that fills this section while active. */
  campaign_id?: string
  /** Top up from the section's normal feed after pinned / deal / rule products. */
  auto_fill?: boolean
  tags?: string[]
  limit?: number
  source?: "category" | "tag" | "manual"
}

export interface SectionManifestVersion {
  id: string
  tab_id: string
  version: number
  snapshot: SectionManifest[]
  created_by: string | null
  scheduled_at: string | null
  status: "applied" | "scheduled" | "expired"
  ab_variant: "A" | "B"
  ab_split_percent: number
  created_at: string
}

export interface ScheduleSectionLayoutPayload {
  scheduled_at: string
}
