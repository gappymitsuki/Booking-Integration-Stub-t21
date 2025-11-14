# Booking Integration API Documentation

## POST `/api/booking/intent`

Creates a booking intent and returns the resolved booking information.

### Request

**Headers:**

```
Content-Type: application/json
```

**Body:**

```typescript
{
  activityId: string;       // Required: ID of the activity
  sourceSurface: string;    // Required: Where booking was initiated
  partnerId?: string;       // Optional: Partner ID if applicable
  sessionId?: string;       // Optional: Client session ID
  locale?: string;          // Optional: User locale (e.g., "en", "ja")
}
```

**Example:**

```json
{
  "activityId": "act_shibuya_001",
  "sourceSurface": "activity_card",
  "partnerId": "partner_abc",
  "sessionId": "session_xyz",
  "locale": "en"
}
```

### Response

**Success (200):**

```typescript
{
  intentId: string;               // ID of created BookingIntent
  activityId: string;             // Activity ID
  mode: BookingIntegrationMode;   // "EXTERNAL_LINK" | "INTERNAL_STUB_PAGE" | "COMING_SOON"
  providerType: BookingProviderType; // "UNKNOWN" | "DIRECT" | "OTA" | "JTB" | "TOKYU" | "OTHER"
  redirectUrl?: string;           // Present if mode is EXTERNAL_LINK
  stubPagePath?: string;          // Present if mode is INTERNAL_STUB_PAGE
  displayProviderName: string;    // Human-readable provider name
}
```

**Example Success Response:**

```json
{
  "intentId": "bkint_abc123",
  "activityId": "act_shibuya_001",
  "mode": "EXTERNAL_LINK",
  "providerType": "OTA",
  "redirectUrl": "https://booking.com/activity/123?source=gappy&bookingIntentId=bkint_abc123",
  "displayProviderName": "Booking Partner"
}
```

### Error Responses

**400 Bad Request - Missing Required Fields:**

```json
{
  "error": "MISSING_ACTIVITY_ID",
  "message": "activityId is required and must be a string"
}
```

**400 Bad Request - Invalid JSON:**

```json
{
  "error": "INVALID_REQUEST",
  "message": "Invalid JSON in request body"
}
```

**404 Not Found - Activity Not Found:**

```json
{
  "error": "ACTIVITY_NOT_FOUND",
  "message": "Activity not found: act_invalid_id"
}
```

**500 Internal Server Error:**

```json
{
  "error": "INTERNAL_ERROR",
  "message": "Failed to resolve booking intent. Please try again."
}
```

## Source Surface Values

The `sourceSurface` field tracks where the booking was initiated. Common values:

- `"activity_card"` - From an activity card in a list view
- `"activity_detail"` - From the activity detail page
- `"partner_widget"` - From a partner's embedded widget
- `"search_results"` - From search results page
- `"recommendations"` - From recommendations section
- `"map_view"` - From map view pin

## Booking Integration Modes

### EXTERNAL_LINK

User is redirected to an external booking URL.

**Response includes:**

- `redirectUrl`: Full URL to redirect to (includes tracking params)

**Client should:**

- Open URL in new tab using `window.open(redirectUrl, "_blank", "noopener,noreferrer")`

### INTERNAL_STUB_PAGE

User is shown an internal Gappy stub page.

**Response includes:**

- `stubPagePath`: Path to internal page (e.g., `/booking/bkint_abc123`)

**Client should:**

- Navigate to stub page using router (e.g., `router.push(stubPagePath)`)

### COMING_SOON

Booking is not yet available.

**Response includes:**

- Neither `redirectUrl` nor `stubPagePath`

**Client should:**

- Show a "coming soon" message (modal/toast/alert)

## Provider Types

- `UNKNOWN` - Provider type could not be determined
- `DIRECT` - Direct booking with activity owner
- `OTA` - Online Travel Agency (Booking.com, Klook, Viator, etc.)
- `JTB` - JTB travel services
- `TOKYU` - Tokyu travel services
- `OTHER` - Other provider types

## Rate Limiting

Currently no rate limiting is enforced, but future versions may implement:

- Per-IP rate limits
- Per-session rate limits
- Per-activity rate limits

## Event Logging

Every booking intent creation automatically logs an event to the `EventLog` table:

**Event Type:** `BOOKING_INTENT_CREATED`

**Event Data:**

```json
{
  "bookingIntentId": "bkint_abc123",
  "activityId": "act_shibuya_001",
  "partnerId": "partner_abc",
  "sourceSurface": "activity_card",
  "mode": "EXTERNAL_LINK",
  "providerType": "OTA",
  "locale": "en"
}
```

## Integration Examples

### JavaScript/TypeScript

```typescript
async function createBookingIntent(activityId: string) {
  const response = await fetch("/api/booking/intent", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      activityId,
      sourceSurface: "activity_card",
      locale: "en",
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message);
  }

  const data = await response.json();

  // Handle different modes
  switch (data.mode) {
    case "EXTERNAL_LINK":
      window.open(data.redirectUrl, "_blank", "noopener,noreferrer");
      break;
    case "INTERNAL_STUB_PAGE":
      router.push(data.stubPagePath);
      break;
    case "COMING_SOON":
      alert("Booking coming soon!");
      break;
  }
}
```

### cURL

```bash
curl -X POST http://localhost:3000/api/booking/intent \
  -H "Content-Type: application/json" \
  -d '{
    "activityId": "act_shibuya_001",
    "sourceSurface": "activity_card",
    "locale": "en"
  }'
```

## Testing

### Create Test Activity

```typescript
// Using Prisma
await prisma.activity.create({
  data: {
    name: "Test Activity",
    bookingUrl: "https://example.com/booking",
  },
});
```

### Test External Link Mode

```bash
curl -X POST http://localhost:3000/api/booking/intent \
  -H "Content-Type: application/json" \
  -d '{
    "activityId": "act_with_booking_url",
    "sourceSurface": "test"
  }'
```

### Test Coming Soon Mode

```bash
curl -X POST http://localhost:3000/api/booking/intent \
  -H "Content-Type: application/json" \
  -d '{
    "activityId": "act_without_booking_url",
    "sourceSurface": "test"
  }'
```
