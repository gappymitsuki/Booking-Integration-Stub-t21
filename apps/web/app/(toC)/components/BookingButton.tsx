/**
 * BookingButton Component
 *
 * Unified booking button component that handles all booking intents
 * through the booking integration layer.
 *
 * 予約ボタンコンポーネント
 * 予約統合レイヤーを通じてすべての予約インテントを処理
 */

"use client";

import React from "react";
import { Button } from "@gappy/ui";
import { useBookingIntent } from "../hooks/useBookingIntent";
import type { BookingIntentResolved } from "@gappy/core";

export interface BookingButtonProps {
  activityId: string;
  sourceSurface: string;
  partnerId?: string;
  sessionId?: string;
  locale?: string;
  className?: string;
  label?: string;
  onSuccess?: (resolved: BookingIntentResolved) => void;
  onError?: (error: string) => void;
}

/**
 * BookingButton
 *
 * A button component that triggers the unified booking flow.
 * Can be used in activity cards, detail pages, or any other surface.
 *
 * Usage:
 * ```tsx
 * <BookingButton
 *   activityId={activity.id}
 *   sourceSurface="activity_card"
 *   partnerId={partnerId}
 *   locale="en"
 * />
 * ```
 */
export function BookingButton({
  activityId,
  sourceSurface,
  partnerId,
  sessionId,
  locale = "en",
  className,
  label,
  onSuccess,
  onError,
}: BookingButtonProps) {
  const { isLoading, triggerBooking } = useBookingIntent({
    activityId,
    sourceSurface,
    partnerId,
    sessionId,
    locale,
    onSuccess,
    onError,
  });

  // Default label based on locale
  // ロケールに基づくデフォルトラベル
  const defaultLabel =
    locale === "ja" ? "予約 / 空き確認" : "Book / Check availability";

  return (
    <Button
      onClick={triggerBooking}
      disabled={isLoading}
      isLoading={isLoading}
      variant="primary"
      className={className}
    >
      {label || defaultLabel}
    </Button>
  );
}
