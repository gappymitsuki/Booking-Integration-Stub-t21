/**
 * Booking Integration Stub v1
 *
 * Core booking domain types and logic for Gappy.
 * This module provides a unified abstraction layer for all booking operations,
 * allowing us to track booking intents and manage different integration modes.
 *
 * 予約統合スタブ v1
 * Gappy の中核予約ドメインタイプとロジック
 */

import { prisma } from "@gappy/db";

/**
 * Booking integration mode - determines how the booking flow is handled
 * 予約統合モード
 */
export type BookingIntegrationMode =
  | "EXTERNAL_LINK"        // Redirect to external OTA or provider
  | "INTERNAL_STUB_PAGE"   // Show internal Gappy stub page
  | "COMING_SOON";         // No booking available yet

/**
 * Booking provider type - categorizes the booking source
 * 予約プロバイダータイプ
 */
export type BookingProviderType =
  | "UNKNOWN"
  | "DIRECT"        // Direct booking with activity owner
  | "OTA"           // Generic OTA (e.g. Booking.com, Klook)
  | "JTB"
  | "TOKYU"
  | "OTHER";        // Catch-all; extend later

/**
 * Configuration for how an activity's booking should be handled
 * アクティビティの予約処理設定
 */
export interface ActivityBookingConfig {
  activityId: string;
  mode: BookingIntegrationMode;
  providerType: BookingProviderType;
  externalUrlTemplate?: string; // e.g. "https://provider.com/activities/{providerActivityId}?ref=gappy"
  providerActivityId?: string;  // ID used by provider, optional
  notes?: string;
}

/**
 * Input data for creating a booking intent
 * 予約インテント作成の入力データ
 */
export interface BookingIntentInput {
  activityId: string;
  sourceSurface: string;  // e.g. "activity_card", "activity_detail", "partner_widget"
  partnerId?: string | null;
  sessionId?: string | null;
  locale?: string;        // "en", "ja", ...
}

/**
 * Resolved booking intent with all necessary information for the client
 * クライアント用に解決された予約インテント
 */
export interface BookingIntentResolved {
  intentId: string;               // ID of BookingIntent in DB
  activityId: string;
  mode: BookingIntegrationMode;
  providerType: BookingProviderType;
  redirectUrl?: string;           // for EXTERNAL_LINK
  stubPagePath?: string;          // for INTERNAL_STUB_PAGE, e.g. `/booking/${intentId}`
  displayProviderName: string;    // e.g. "Official Site", "Booking.com", "Coming soon"
}

/**
 * Get display name for a provider type
 * プロバイダータイプの表示名を取得
 */
function getProviderDisplayName(
  providerType: BookingProviderType,
  mode: BookingIntegrationMode
): string {
  if (mode === "COMING_SOON") {
    return "Coming soon";
  }

  switch (providerType) {
    case "DIRECT":
      return "Official Site";
    case "OTA":
      return "Booking Partner";
    case "JTB":
      return "JTB";
    case "TOKYU":
      return "Tokyu";
    case "OTHER":
      return "External Site";
    case "UNKNOWN":
    default:
      return "Booking Site";
  }
}

/**
 * Build redirect URL with tracking parameters
 * トラッキングパラメータ付きのリダイレクトURLを構築
 */
function buildRedirectUrl(
  baseUrl: string,
  bookingIntentId: string
): string {
  try {
    const url = new URL(baseUrl);
    url.searchParams.set("source", "gappy");
    url.searchParams.set("bookingIntentId", bookingIntentId);
    return url.toString();
  } catch (error) {
    // If URL parsing fails, return as-is
    console.warn("Failed to parse URL for tracking params:", baseUrl, error);
    return baseUrl;
  }
}

/**
 * Determine booking configuration from activity data
 * アクティビティデータから予約設定を決定
 */
function determineBookingConfig(activity: {
  id: string;
  bookingUrl?: string | null;
  externalUrl?: string | null;
}): ActivityBookingConfig {
  // Check for external booking URL
  const externalUrl = activity.bookingUrl || activity.externalUrl;

  if (externalUrl && externalUrl.trim().length > 0) {
    // Determine provider type from URL (simple heuristic)
    let providerType: BookingProviderType = "UNKNOWN";
    const urlLower = externalUrl.toLowerCase();

    if (urlLower.includes("jtb")) {
      providerType = "JTB";
    } else if (urlLower.includes("tokyu")) {
      providerType = "TOKYU";
    } else if (
      urlLower.includes("booking.com") ||
      urlLower.includes("klook") ||
      urlLower.includes("viator") ||
      urlLower.includes("getyourguide")
    ) {
      providerType = "OTA";
    } else {
      providerType = "DIRECT";
    }

    return {
      activityId: activity.id,
      mode: "EXTERNAL_LINK",
      providerType,
      externalUrlTemplate: externalUrl,
    };
  }

  // No booking URL available - default to coming soon
  return {
    activityId: activity.id,
    mode: "COMING_SOON",
    providerType: "UNKNOWN",
  };
}

/**
 * Core booking intent resolver
 *
 * This function is the central point for all booking operations.
 * It:
 * 1. Looks up the activity and determines booking configuration
 * 2. Creates a BookingIntent record in the database for tracking
 * 3. Resolves the appropriate redirect URL or stub page path
 * 4. Returns structured data for the client to handle the booking flow
 *
 * すべての予約操作の中心となる関数
 * アクティビティを検索し、予約設定を決定し、
 * BookingIntent レコードを作成して、適切なリダイレクトURLまたは
 * スタブページパスを解決します
 */
export async function resolveBookingIntent(
  input: BookingIntentInput
): Promise<BookingIntentResolved> {
  // 1. Look up activity
  // アクティビティを検索
  const activity = await prisma.activity.findUnique({
    where: { id: input.activityId },
    select: {
      id: true,
      name: true,
      bookingUrl: true,
      externalUrl: true,
    },
  });

  if (!activity) {
    throw new Error(`Activity not found: ${input.activityId}`);
  }

  // 2. Determine booking configuration
  // 予約設定を決定
  const config = determineBookingConfig(activity);

  // 3. Create BookingIntent record for analytics and tracking
  // 分析とトラッキングのために BookingIntent レコードを作成
  const bookingIntent = await prisma.bookingIntent.create({
    data: {
      activityId: input.activityId,
      partnerId: input.partnerId,
      sessionId: input.sessionId,
      sourceSurface: input.sourceSurface,
      mode: config.mode,
      providerType: config.providerType,
      redirectUrl: config.externalUrlTemplate || null,
      stubPagePath: config.mode === "INTERNAL_STUB_PAGE" ? `/booking/${input.activityId}` : null,
      locale: input.locale,
    },
  });

  // 4. Build resolved intent response
  // 解決されたインテントレスポンスを構築
  const resolved: BookingIntentResolved = {
    intentId: bookingIntent.id,
    activityId: input.activityId,
    mode: config.mode,
    providerType: config.providerType,
    displayProviderName: getProviderDisplayName(config.providerType, config.mode),
  };

  // Add mode-specific fields
  if (config.mode === "EXTERNAL_LINK" && config.externalUrlTemplate) {
    resolved.redirectUrl = buildRedirectUrl(
      config.externalUrlTemplate,
      bookingIntent.id
    );
  } else if (config.mode === "INTERNAL_STUB_PAGE") {
    resolved.stubPagePath = `/booking/${bookingIntent.id}`;
  }

  return resolved;
}

/**
 * Fetch a booking intent by ID
 * IDで予約インテントを取得
 */
export async function getBookingIntent(intentId: string) {
  return await prisma.bookingIntent.findUnique({
    where: { id: intentId },
    include: {
      activity: {
        select: {
          id: true,
          name: true,
          description: true,
          area: true,
          duration: true,
          bookingUrl: true,
        },
      },
    },
  });
}
