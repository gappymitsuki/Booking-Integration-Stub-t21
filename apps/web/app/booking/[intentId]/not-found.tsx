/**
 * Not Found Page for Booking Intent
 * 予約インテントが見つからない場合のページ
 */

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Booking Not Found
        </h1>
        <p className="text-lg text-gray-600 mb-8">
          The booking you're looking for doesn't exist or has expired.
        </p>
        <a
          href="/"
          className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Back to Home
        </a>
      </div>
    </div>
  );
}
