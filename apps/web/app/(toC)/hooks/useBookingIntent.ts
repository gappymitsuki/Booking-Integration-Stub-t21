/**
 * useBookingIntent Hook
 *
 * React hook for handling booking intent operations.
 * Provides a simple interface for triggering booking flows from any component.
 *
 * 予約インテント用 React フック
 */

"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { BookingIntentResolved } from "@gappy/core";

export interface UseBookingIntentOptions {
  activityId: string;
  sourceSurface: string;
  partnerId?: string;
  sessionId?: string;
  locale?: string;
  onSuccess?: (resolved: BookingIntentResolved) => void;
  onError?: (error: string) => void;
}

export interface UseBookingIntentResult {
  isLoading: boolean;
  lastError: string | null;
  triggerBooking: () => Promise<void>;
}

/**
 * Custom hook for booking intent operations
 * 予約インテント操作用のカスタムフック
 */
export function useBookingIntent(
  options: UseBookingIntentOptions
): UseBookingIntentResult {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const triggerBooking = useCallback(async () => {
    setIsLoading(true);
    setLastError(null);

    try {
      // Call the booking intent API
      // 予約インテント API を呼び出す
      const response = await fetch("/api/booking/intent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          activityId: options.activityId,
          sourceSurface: options.sourceSurface,
          partnerId: options.partnerId,
          sessionId: options.sessionId,
          locale: options.locale,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({
          message: "Failed to create booking intent",
        }));
        throw new Error(errorData.message || "Failed to create booking intent");
      }

      const resolved: BookingIntentResolved = await response.json();

      // Fire-and-forget event logging for redirect performed
      // リダイレクト実行のイベントログを記録 (非同期)
      if (resolved.mode === "EXTERNAL_LINK" || resolved.mode === "INTERNAL_STUB_PAGE") {
        // In a real implementation, you'd call a logging endpoint here
        // 実際の実装では、ここでログエンドポイントを呼び出します
        console.log("Booking redirect performed:", {
          bookingIntentId: resolved.intentId,
          activityId: resolved.activityId,
          mode: resolved.mode,
          providerType: resolved.providerType,
          redirectUrl: resolved.redirectUrl,
        });
      }

      // Handle different booking modes
      // 異なる予約モードを処理
      switch (resolved.mode) {
        case "EXTERNAL_LINK":
          if (resolved.redirectUrl) {
            // Open external booking URL in new tab
            // 外部予約 URL を新しいタブで開く
            window.open(resolved.redirectUrl, "_blank", "noopener,noreferrer");
          } else {
            throw new Error("No redirect URL provided for external link mode");
          }
          break;

        case "INTERNAL_STUB_PAGE":
          if (resolved.stubPagePath) {
            // Navigate to internal stub page
            // 内部スタブページに移動
            router.push(resolved.stubPagePath);
          } else {
            throw new Error("No stub page path provided for internal stub mode");
          }
          break;

        case "COMING_SOON":
          // Show "coming soon" message
          // "近日公開" メッセージを表示
          if (typeof window !== "undefined" && window.alert) {
            alert(
              "Booking for this activity is not available yet. Coming soon!\n\nこのアクティビティの予約はまだ利用できません。近日公開！"
            );
          }
          break;

        default:
          throw new Error(`Unknown booking mode: ${resolved.mode}`);
      }

      // Call success callback if provided
      // 成功コールバックを呼び出す
      if (options.onSuccess) {
        options.onSuccess(resolved);
      }
    } catch (error: any) {
      const errorMessage = error.message || "Failed to process booking";
      setLastError(errorMessage);

      // Call error callback if provided
      // エラーコールバックを呼び出す
      if (options.onError) {
        options.onError(errorMessage);
      } else {
        // Default error handling
        // デフォルトのエラー処理
        if (typeof window !== "undefined" && window.alert) {
          alert(
            `We couldn't start the booking right now. Please try again.\n\n予約を開始できませんでした。もう一度お試しください。\n\nError: ${errorMessage}`
          );
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, [options, router]);

  return {
    isLoading,
    lastError,
    triggerBooking,
  };
}
