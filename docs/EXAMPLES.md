# Booking Integration Examples

This document provides real-world usage examples for the Booking Integration Stub v1.

## Table of Contents

1. [Basic Activity Card Integration](#basic-activity-card-integration)
2. [Activity Detail Page Integration](#activity-detail-page-integration)
3. [Partner Widget Integration](#partner-widget-integration)
4. [Custom Booking Flow](#custom-booking-flow)
5. [Server-Side Integration](#server-side-integration)
6. [Analytics Integration](#analytics-integration)

---

## Basic Activity Card Integration

Simple integration in an activity card component:

```tsx
// app/(toC)/components/ActivityCard.tsx
import { BookingButton } from "./BookingButton";

interface ActivityCardProps {
  activity: {
    id: string;
    name: string;
    description: string;
    imageUrl: string;
    area: string;
  };
}

export function ActivityCard({ activity }: ActivityCardProps) {
  return (
    <div className="activity-card">
      <img src={activity.imageUrl} alt={activity.name} />
      <div className="card-content">
        <h3>{activity.name}</h3>
        <p className="area">{activity.area}</p>
        <p className="description">{activity.description}</p>

        <div className="card-actions">
          <BookingButton
            activityId={activity.id}
            sourceSurface="activity_card"
            locale="en"
          />
        </div>
      </div>
    </div>
  );
}
```

---

## Activity Detail Page Integration

Full detail page with custom success handling:

```tsx
// app/(toC)/activity/[id]/page.tsx
"use client";

import { useState } from "react";
import { BookingButton } from "@/app/(toC)/components/BookingButton";
import type { BookingIntentResolved } from "@gappy/core";

interface ActivityDetailProps {
  params: { id: string };
}

export default function ActivityDetailPage({ params }: ActivityDetailProps) {
  const [bookingStatus, setBookingStatus] = useState<string>("");

  const handleBookingSuccess = (resolved: BookingIntentResolved) => {
    // Track in your analytics
    console.log("Booking initiated:", {
      intentId: resolved.intentId,
      mode: resolved.mode,
      provider: resolved.displayProviderName,
    });

    // Show success message based on mode
    switch (resolved.mode) {
      case "EXTERNAL_LINK":
        setBookingStatus(
          `Redirecting to ${resolved.displayProviderName}...`
        );
        break;
      case "INTERNAL_STUB_PAGE":
        setBookingStatus("Loading booking page...");
        break;
      case "COMING_SOON":
        setBookingStatus("This booking will be available soon!");
        break;
    }
  };

  const handleBookingError = (error: string) => {
    setBookingStatus(`Error: ${error}`);
  };

  return (
    <div className="activity-detail">
      <h1>Shibuya Walking Tour</h1>
      <p>Explore the vibrant streets of Shibuya...</p>

      <div className="booking-section">
        <BookingButton
          activityId={params.id}
          sourceSurface="activity_detail"
          sessionId={getSessionId()} // Your session management
          locale="en"
          onSuccess={handleBookingSuccess}
          onError={handleBookingError}
        />

        {bookingStatus && (
          <div className="booking-status">{bookingStatus}</div>
        )}
      </div>
    </div>
  );
}

function getSessionId(): string {
  // Implement your session ID logic
  return "session_" + Date.now();
}
```

---

## Partner Widget Integration

Integration for partner surfaces with partner tracking:

```tsx
// app/(toC)/components/PartnerActivityWidget.tsx
"use client";

import { BookingButton } from "./BookingButton";

interface PartnerActivityWidgetProps {
  activity: {
    id: string;
    name: string;
    thumbnailUrl: string;
  };
  partnerId: string;
  widgetId: string;
}

export function PartnerActivityWidget({
  activity,
  partnerId,
  widgetId,
}: PartnerActivityWidgetProps) {
  return (
    <div className="partner-widget" data-widget-id={widgetId}>
      <img src={activity.thumbnailUrl} alt={activity.name} />
      <h4>{activity.name}</h4>

      <BookingButton
        activityId={activity.id}
        sourceSurface="partner_widget"
        partnerId={partnerId}
        locale="en"
        className="partner-booking-btn"
        label="Check Availability"
        onSuccess={(resolved) => {
          // Report to partner analytics
          reportToPartner({
            partnerId,
            widgetId,
            event: "booking_initiated",
            intentId: resolved.intentId,
          });
        }}
      />
    </div>
  );
}

function reportToPartner(data: any) {
  // Your partner reporting logic
  console.log("Partner event:", data);
}
```

---

## Custom Booking Flow

Advanced usage with the `useBookingIntent` hook for custom flows:

```tsx
// app/(toC)/components/CustomBookingFlow.tsx
"use client";

import { useState } from "react";
import { useBookingIntent } from "../hooks/useBookingIntent";
import { Button } from "@gappy/ui";

interface CustomBookingFlowProps {
  activityId: string;
}

export function CustomBookingFlow({ activityId }: CustomBookingFlowProps) {
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const { isLoading, lastError, triggerBooking } = useBookingIntent({
    activityId,
    sourceSurface: "custom_checkout_flow",
    locale: "en",
    onSuccess: (resolved) => {
      console.log("Booking success:", resolved);
      setShowConfirmation(true);
    },
    onError: (error) => {
      console.error("Booking error:", error);
      alert(`Failed to create booking: ${error}`);
    },
  });

  const handleBookClick = () => {
    if (!agreedToTerms) {
      alert("Please agree to terms and conditions");
      return;
    }

    triggerBooking();
  };

  if (showConfirmation) {
    return (
      <div className="confirmation">
        <h3>✓ Booking Initiated</h3>
        <p>
          Your booking request has been processed. Check your email for
          details.
        </p>
      </div>
    );
  }

  return (
    <div className="custom-booking-flow">
      <h3>Ready to Book?</h3>

      <div className="terms">
        <label>
          <input
            type="checkbox"
            checked={agreedToTerms}
            onChange={(e) => setAgreedToTerms(e.target.checked)}
          />
          I agree to the terms and conditions
        </label>
      </div>

      <Button
        onClick={handleBookClick}
        disabled={!agreedToTerms || isLoading}
        isLoading={isLoading}
        variant="primary"
      >
        Confirm Booking
      </Button>

      {lastError && <div className="error">{lastError}</div>}
    </div>
  );
}
```

---

## Server-Side Integration

Using the booking resolver directly in server components:

```tsx
// app/api/admin/bookings/create/route.ts
import { NextRequest, NextResponse } from "next/server";
import { resolveBookingIntent } from "@gappy/core";

export async function POST(request: NextRequest) {
  const { activityId, userId } = await request.json();

  // Admin creating booking on behalf of user
  const resolved = await resolveBookingIntent({
    activityId,
    sourceSurface: "admin_panel",
    partnerId: null,
    sessionId: userId,
    locale: "en",
  });

  // Store booking in your system
  // ...

  return NextResponse.json({
    success: true,
    bookingIntentId: resolved.intentId,
    redirectUrl: resolved.redirectUrl,
  });
}
```

```tsx
// app/(admin)/create-booking/page.tsx
import { getBookingIntent } from "@gappy/core";

export default async function CreateBookingPage({
  searchParams,
}: {
  searchParams: { intentId?: string };
}) {
  if (!searchParams.intentId) {
    return <div>No booking intent specified</div>;
  }

  const bookingIntent = await getBookingIntent(searchParams.intentId);

  if (!bookingIntent) {
    return <div>Booking intent not found</div>;
  }

  return (
    <div>
      <h1>Booking Details</h1>
      <p>Activity: {bookingIntent.activity.name}</p>
      <p>Mode: {bookingIntent.mode}</p>
      <p>Provider: {bookingIntent.providerType}</p>
      <p>Created: {bookingIntent.createdAt.toLocaleString()}</p>
    </div>
  );
}
```

---

## Analytics Integration

Integrating with your analytics system:

```typescript
// lib/analytics.ts
import type { BookingIntentResolved } from "@gappy/core";

export function trackBookingIntent(
  resolved: BookingIntentResolved,
  metadata?: Record<string, any>
) {
  // Example: Google Analytics
  if (typeof window !== "undefined" && (window as any).gtag) {
    (window as any).gtag("event", "booking_intent_created", {
      activity_id: resolved.activityId,
      intent_id: resolved.intentId,
      booking_mode: resolved.mode,
      provider_type: resolved.providerType,
      provider_name: resolved.displayProviderName,
      ...metadata,
    });
  }

  // Example: Segment
  if (typeof window !== "undefined" && (window as any).analytics) {
    (window as any).analytics.track("Booking Intent Created", {
      activityId: resolved.activityId,
      intentId: resolved.intentId,
      mode: resolved.mode,
      providerType: resolved.providerType,
      ...metadata,
    });
  }

  // Example: Custom analytics endpoint
  fetch("/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      event: "booking_intent_created",
      data: {
        ...resolved,
        ...metadata,
      },
    }),
  }).catch((err) => console.error("Analytics tracking failed:", err));
}
```

Usage with BookingButton:

```tsx
import { BookingButton } from "@/app/(toC)/components/BookingButton";
import { trackBookingIntent } from "@/lib/analytics";

export function TrackedActivityCard({ activity }) {
  return (
    <div className="activity-card">
      <h3>{activity.name}</h3>

      <BookingButton
        activityId={activity.id}
        sourceSurface="activity_card"
        onSuccess={(resolved) => {
          trackBookingIntent(resolved, {
            activityName: activity.name,
            activityArea: activity.area,
            userSegment: "international_traveler",
          });
        }}
      />
    </div>
  );
}
```

---

## List View with Multiple Activities

```tsx
// app/(toC)/activities/page.tsx
import { BookingButton } from "@/app/(toC)/components/BookingButton";

export default function ActivitiesListPage({
  activities,
}: {
  activities: Activity[];
}) {
  return (
    <div className="activities-list">
      <h1>Activities in Tokyo</h1>

      <div className="grid">
        {activities.map((activity) => (
          <div key={activity.id} className="activity-item">
            <h3>{activity.name}</h3>
            <p>{activity.description}</p>

            <BookingButton
              activityId={activity.id}
              sourceSurface="activity_list"
              locale="en"
              label="Book Now"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
```

---

## Error Handling Examples

```tsx
// app/(toC)/components/RobustBookingButton.tsx
"use client";

import { useState } from "react";
import { BookingButton } from "./BookingButton";
import type { BookingIntentResolved } from "@gappy/core";

export function RobustBookingButton({ activityId }: { activityId: string }) {
  const [errorCount, setErrorCount] = useState(0);
  const [lastError, setLastError] = useState<string>("");

  const handleError = (error: string) => {
    setErrorCount((c) => c + 1);
    setLastError(error);

    // Retry logic
    if (errorCount < 2) {
      console.log(`Retrying after error (attempt ${errorCount + 1})`);
      // Could implement automatic retry here
    } else {
      // Show user-friendly error after multiple failures
      alert(
        "We're having trouble processing your booking. Please try again later or contact support."
      );
    }
  };

  const handleSuccess = (resolved: BookingIntentResolved) => {
    // Reset error state on success
    setErrorCount(0);
    setLastError("");
  };

  return (
    <div>
      <BookingButton
        activityId={activityId}
        sourceSurface="activity_detail"
        onSuccess={handleSuccess}
        onError={handleError}
      />

      {lastError && errorCount > 0 && (
        <div className="error-message">
          Failed to create booking. Please try again.
        </div>
      )}
    </div>
  );
}
```

---

## Testing Example

```typescript
// __tests__/booking-integration.test.ts
import { resolveBookingIntent } from "@gappy/core";
import { prisma } from "@gappy/db";

describe("Booking Integration", () => {
  it("should create booking intent for activity with external URL", async () => {
    // Create test activity
    const activity = await prisma.activity.create({
      data: {
        name: "Test Activity",
        bookingUrl: "https://example.com/booking",
      },
    });

    // Resolve booking intent
    const resolved = await resolveBookingIntent({
      activityId: activity.id,
      sourceSurface: "test",
    });

    // Assertions
    expect(resolved.mode).toBe("EXTERNAL_LINK");
    expect(resolved.redirectUrl).toContain("example.com/booking");
    expect(resolved.redirectUrl).toContain("source=gappy");
    expect(resolved.intentId).toBeDefined();

    // Cleanup
    await prisma.bookingIntent.delete({ where: { id: resolved.intentId } });
    await prisma.activity.delete({ where: { id: activity.id } });
  });

  it("should handle activity without booking URL", async () => {
    const activity = await prisma.activity.create({
      data: {
        name: "Test Activity No URL",
        bookingUrl: null,
      },
    });

    const resolved = await resolveBookingIntent({
      activityId: activity.id,
      sourceSurface: "test",
    });

    expect(resolved.mode).toBe("COMING_SOON");
    expect(resolved.redirectUrl).toBeUndefined();
    expect(resolved.stubPagePath).toBeUndefined();

    // Cleanup
    await prisma.bookingIntent.delete({ where: { id: resolved.intentId } });
    await prisma.activity.delete({ where: { id: activity.id } });
  });
});
```

---

These examples cover most common use cases for the Booking Integration Stub v1. For more advanced scenarios, refer to the main documentation or the source code in `packages/core/src/booking.ts`.
