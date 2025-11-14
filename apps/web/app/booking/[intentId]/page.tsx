/**
 * Booking Stub Page
 *
 * This is a temporary stub page for INTERNAL_STUB_PAGE mode.
 * It provides a clear message to users that booking via Gappy is coming soon.
 *
 * 予約スタブページ
 * INTERNAL_STUB_PAGE モード用の一時的なスタブページ
 */

import { notFound } from "next/navigation";
import { getBookingIntent } from "@gappy/core";
import { logBookingStubPageViewed } from "@gappy/core";
import { Button } from "@gappy/ui";

interface BookingStubPageProps {
  params: {
    intentId: string;
  };
}

/**
 * Booking Stub Page Component
 * 予約スタブページコンポーネント
 */
export default async function BookingStubPage({
  params,
}: BookingStubPageProps) {
  const { intentId } = params;

  // Fetch booking intent from database
  // データベースから予約インテントを取得
  const bookingIntent = await getBookingIntent(intentId);

  if (!bookingIntent) {
    notFound();
  }

  // Log page view event (fire-and-forget)
  // ページビューイベントをログに記録 (非同期)
  logBookingStubPageViewed({
    bookingIntentId: bookingIntent.id,
    activityId: bookingIntent.activityId,
  }).catch((err) => {
    console.error("Failed to log booking stub page viewed event:", err);
  });

  const { activity } = bookingIntent;

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-8 mb-6">
          <div className="text-center mb-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Booking via Gappy – Coming soon
            </h1>
            <p className="text-lg text-gray-600">
              Gappy での予約 – 近日公開
            </p>
          </div>

          <div className="border-t border-gray-200 pt-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              {activity.name}
            </h2>

            {activity.description && (
              <p className="text-gray-700 mb-4">{activity.description}</p>
            )}

            <div className="grid grid-cols-2 gap-4 text-sm">
              {activity.area && (
                <div>
                  <span className="font-medium text-gray-600">Area:</span>
                  <span className="ml-2 text-gray-900">{activity.area}</span>
                </div>
              )}
              {activity.duration && (
                <div>
                  <span className="font-medium text-gray-600">Duration:</span>
                  <span className="ml-2 text-gray-900">
                    {activity.duration} minutes
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Coming Soon Message */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">
            📅 Booking Setup in Progress
          </h3>
          <p className="text-blue-800 mb-4">
            We're still setting up bookings for this activity. You can still
            visit the place directly or ask your hotel staff for help.
          </p>
          <p className="text-blue-800 text-sm">
            このアクティビティの予約はまだ準備中です。
            直接訪問するか、ホテルのスタッフにお尋ねください。
          </p>
        </div>

        {/* Alternative Options */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Alternative Options
          </h3>

          {activity.bookingUrl ? (
            <div className="mb-4">
              <p className="text-gray-700 mb-3">
                You can book directly through the official website:
              </p>
              <a
                href={activity.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block"
              >
                <Button variant="outline">Visit Official Website</Button>
              </a>
            </div>
          ) : (
            <div className="text-gray-600 space-y-2">
              <p>• Visit the location directly</p>
              <p>• Ask your hotel concierge for assistance</p>
              <p>• Check back later for direct booking via Gappy</p>
            </div>
          )}
        </div>

        {/* Back Button */}
        <div className="mt-8 text-center">
          <a href="/" className="inline-block">
            <Button variant="secondary">← Back to Activities</Button>
          </a>
        </div>

        {/* Debug Info (only in development) */}
        {process.env.NODE_ENV === "development" && (
          <div className="mt-8 p-4 bg-gray-100 rounded text-xs text-gray-600">
            <p className="font-mono">
              Booking Intent ID: {bookingIntent.id}
            </p>
            <p className="font-mono">Mode: {bookingIntent.mode}</p>
            <p className="font-mono">
              Provider: {bookingIntent.providerType}
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
