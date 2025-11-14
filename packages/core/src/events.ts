/**
 * Event Logging for Booking Operations
 *
 * Helpers to log booking-related events for analytics and PMF tracking.
 * These events are crucial for understanding user behavior and partner reporting.
 *
 * 予約操作のイベントログ
 * 分析とPMFトラッキングのための予約関連イベントをログ
 */

import { prisma } from "@gappy/db";
import type { BookingIntegrationMode, BookingProviderType } from "./booking";

/**
 * Event type enum for booking-related events
 * 予約関連イベントのイベントタイプ
 */
export enum BookingEventType {
  BOOKING_INTENT_CREATED = "BOOKING_INTENT_CREATED",
  BOOKING_REDIRECT_PERFORMED = "BOOKING_REDIRECT_PERFORMED",
  BOOKING_STUB_PAGE_VIEWED = "BOOKING_STUB_PAGE_VIEWED",
}

/**
 * Log when a booking intent is created
 * 予約インテントが作成されたときにログを記録
 */
export async function logBookingIntentCreated(params: {
  bookingIntentId: string;
  activityId: string;
  partnerId?: string | null;
  sourceSurface: string;
  mode: BookingIntegrationMode;
  providerType: BookingProviderType;
  locale?: string;
}): Promise<void> {
  try {
    await prisma.eventLog.create({
      data: {
        type: BookingEventType.BOOKING_INTENT_CREATED,
        data: {
          bookingIntentId: params.bookingIntentId,
          activityId: params.activityId,
          partnerId: params.partnerId,
          sourceSurface: params.sourceSurface,
          mode: params.mode,
          providerType: params.providerType,
          locale: params.locale,
        },
      },
    });
  } catch (error) {
    // Log errors but don't throw - event logging should not break the booking flow
    // エラーをログに記録するが、スローしない - イベントログは予約フローを壊してはいけない
    console.error("Failed to log BOOKING_INTENT_CREATED event:", error);
  }
}

/**
 * Log when a booking redirect is performed
 * 予約リダイレクトが実行されたときにログを記録
 */
export async function logBookingRedirectPerformed(params: {
  bookingIntentId: string;
  activityId: string;
  mode: BookingIntegrationMode;
  providerType: BookingProviderType;
  redirectUrl?: string;
}): Promise<void> {
  try {
    await prisma.eventLog.create({
      data: {
        type: BookingEventType.BOOKING_REDIRECT_PERFORMED,
        data: {
          bookingIntentId: params.bookingIntentId,
          activityId: params.activityId,
          mode: params.mode,
          providerType: params.providerType,
          redirectUrl: params.redirectUrl,
        },
      },
    });
  } catch (error) {
    console.error("Failed to log BOOKING_REDIRECT_PERFORMED event:", error);
  }
}

/**
 * Log when a booking stub page is viewed
 * 予約スタブページが表示されたときにログを記録
 */
export async function logBookingStubPageViewed(params: {
  bookingIntentId: string;
  activityId: string;
}): Promise<void> {
  try {
    await prisma.eventLog.create({
      data: {
        type: BookingEventType.BOOKING_STUB_PAGE_VIEWED,
        data: {
          bookingIntentId: params.bookingIntentId,
          activityId: params.activityId,
        },
      },
    });
  } catch (error) {
    console.error("Failed to log BOOKING_STUB_PAGE_VIEWED event:", error);
  }
}
