/**
 * Booking Intent API Route
 *
 * This is the central API endpoint for all booking operations in Gappy.
 * It creates a BookingIntent record and resolves the appropriate booking flow.
 *
 * 予約インテント API ルート
 * Gappy のすべての予約操作の中心となる API エンドポイント
 */

import { NextRequest, NextResponse } from "next/server";
import {
  resolveBookingIntent,
  type BookingIntentInput,
  type BookingIntentResolved,
} from "@gappy/core";
import { logBookingIntentCreated } from "@gappy/core";

/**
 * Request body type for booking intent API
 * 予約インテント API のリクエストボディタイプ
 */
type BookingIntentRequestBody = {
  activityId: string;
  sourceSurface: string;
  partnerId?: string | null;
  sessionId?: string | null;
  locale?: string;
};

/**
 * API Response type
 * API レスポンスタイプ
 */
type BookingIntentApiResponse = BookingIntentResolved;

/**
 * Error response type
 * エラーレスポンスタイプ
 */
type ErrorResponse = {
  error: string;
  message: string;
};

/**
 * POST /api/booking/intent
 *
 * Creates a booking intent and returns the resolved booking information.
 * 予約インテントを作成し、解決された予約情報を返します
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<BookingIntentApiResponse | ErrorResponse>> {
  try {
    // Parse request body
    // リクエストボディを解析
    let body: BookingIntentRequestBody;
    try {
      body = await request.json();
    } catch (error) {
      return NextResponse.json(
        {
          error: "INVALID_REQUEST",
          message: "Invalid JSON in request body",
        },
        { status: 400 }
      );
    }

    // Validate required fields
    // 必須フィールドを検証
    if (!body.activityId || typeof body.activityId !== "string") {
      return NextResponse.json(
        {
          error: "MISSING_ACTIVITY_ID",
          message: "activityId is required and must be a string",
        },
        { status: 400 }
      );
    }

    if (!body.sourceSurface || typeof body.sourceSurface !== "string") {
      return NextResponse.json(
        {
          error: "MISSING_SOURCE_SURFACE",
          message: "sourceSurface is required and must be a string",
        },
        { status: 400 }
      );
    }

    // Build input for resolver
    // リゾルバーの入力を構築
    const input: BookingIntentInput = {
      activityId: body.activityId,
      sourceSurface: body.sourceSurface,
      partnerId: body.partnerId,
      sessionId: body.sessionId,
      locale: body.locale,
    };

    // Resolve booking intent
    // 予約インテントを解決
    let resolved: BookingIntentResolved;
    try {
      resolved = await resolveBookingIntent(input);
    } catch (error: any) {
      // Handle specific errors
      // 特定のエラーを処理
      if (error.message?.includes("Activity not found")) {
        return NextResponse.json(
          {
            error: "ACTIVITY_NOT_FOUND",
            message: `Activity not found: ${body.activityId}`,
          },
          { status: 404 }
        );
      }

      // Generic error
      console.error("Error resolving booking intent:", error);
      return NextResponse.json(
        {
          error: "INTERNAL_ERROR",
          message: "Failed to resolve booking intent. Please try again.",
        },
        { status: 500 }
      );
    }

    // Log the booking intent creation event
    // 予約インテント作成イベントをログに記録
    // Fire-and-forget; don't block the response
    logBookingIntentCreated({
      bookingIntentId: resolved.intentId,
      activityId: resolved.activityId,
      partnerId: input.partnerId,
      sourceSurface: input.sourceSurface,
      mode: resolved.mode,
      providerType: resolved.providerType,
      locale: input.locale,
    }).catch((err) => {
      console.error("Failed to log booking intent created event:", err);
    });

    // Return successful response
    // 成功レスポンスを返す
    return NextResponse.json(resolved, { status: 200 });
  } catch (error) {
    // Catch-all error handler
    // すべてのエラーのキャッチハンドラ
    console.error("Unexpected error in booking intent API:", error);
    return NextResponse.json(
      {
        error: "INTERNAL_ERROR",
        message: "An unexpected error occurred. Please try again.",
      },
      { status: 500 }
    );
  }
}
