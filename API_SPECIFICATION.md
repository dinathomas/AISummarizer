# Meeting Management API Specification

## Base URL
All API endpoints are prefixed with `/api/`

## Authentication
- Uses Supabase authentication
- All endpoints require authenticated user (except health checks)
- Include `Authorization: Bearer <token>` header

## Response Format
All responses follow consistent JSON structure:
```json
{
  "success": boolean,
  "data": object | array | null,
  "error": string | null,
  "pagination": object | null
}
```

## Error Handling
- HTTP status codes: 200 (success), 400 (bad request), 401 (unauthorized), 404 (not found), 500 (server error)
- Detailed error messages in response body
- Input validation errors include field-specific details

---

## 📁 **Meeting Endpoints**

### `POST /api/meetings/upload`
**Enhanced file upload with meeting metadata**

**Request:**
- Content-Type: `multipart/form-data`
- Body:
  ```
  file: File (required) - .txt, .md, .pdf, .docx
  title: string (required, max 200 chars)
  meeting_date: ISO datetime string (required)
  meeting_type: enum (required) - team_standup | client_call | board_meeting | one_on_one | all_hands | other
  duration_minutes: integer (optional, 1-1440)
  location_platform: string (optional, max 100 chars)
  participants: JSON array (required) - [{"name": "John Doe", "email": "john@example.com", "role": "organizer"}]
  tags: JSON array (optional) - ["Weekly Standup", "Planning"]
  ```

**Response:**
```json
{
  "success": true,
  "data": {
    "meeting": {
      "id": "uuid",
      "title": "Weekly Team Standup",
      "meeting_date": "2024-01-15T10:00:00Z",
      "meeting_type": "team_standup",
      "duration_minutes": 30,
      "location_platform": "zoom",
      "file_info": {
        "original_filename": "standup-transcript.txt",
        "file_size": 2048,
        "file_type": "text/plain"
      },
      "participants": [...],
      "tags": [...],
      "created_at": "2024-01-15T10:30:00Z"
    },
    "summary": {
      "id": "uuid",
      "summary_content": "Generated summary...",
      "summary_type": "standard",
      "openai_model": "gpt-3.5-turbo",
      "original_length": 1500,
      "summary_length": 300,
      "compression_ratio": 80,
      "generated_at": "2024-01-15T10:30:15Z"
    }
  }
}
```

### `GET /api/meetings`
**List meetings with filtering and pagination**

**Query Parameters:**
- `page`: integer (default: 1)
- `limit`: integer (default: 20, max: 100)
- `search`: string (searches title and transcript)
- `meeting_type`: enum filter
- `date_from`: ISO date
- `date_to`: ISO date
- `tags`: comma-separated tag names
- `participants`: comma-separated participant names
- `sort`: string (date_desc | date_asc | title_asc | title_desc)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "title": "Weekly Team Standup",
      "meeting_date": "2024-01-15T10:00:00Z",
      "meeting_type": "team_standup",
      "duration_minutes": 30,
      "participants_count": 5,
      "tags": ["Weekly Standup"],
      "has_summary": true,
      "created_at": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "total_pages": 3,
    "has_next": true,
    "has_prev": false
  }
}
```

### `GET /api/meetings/:id`
**Get detailed meeting information**

**Response:**
```json
{
  "success": true,
  "data": {
    "meeting": {
      "id": "uuid",
      "title": "Weekly Team Standup",
      "meeting_date": "2024-01-15T10:00:00Z",
      "meeting_type": "team_standup",
      "duration_minutes": 30,
      "location_platform": "zoom",
      "original_transcript": "Full transcript text...",
      "file_info": {...},
      "participants": [...],
      "tags": [...],
      "created_at": "2024-01-15T10:30:00Z",
      "updated_at": "2024-01-15T10:30:00Z"
    },
    "summaries": [
      {
        "id": "uuid",
        "summary_content": "Generated summary...",
        "summary_type": "standard",
        "compression_ratio": 80,
        "generated_at": "2024-01-15T10:30:15Z"
      }
    ]
  }
}
```

### `PUT /api/meetings/:id`
**Update meeting metadata (not transcript)**

**Request Body:**
```json
{
  "title": "Updated Meeting Title",
  "meeting_date": "2024-01-15T10:00:00Z",
  "meeting_type": "client_call",
  "duration_minutes": 45,
  "location_platform": "teams",
  "participants": [...],
  "tags": [...]
}
```

### `DELETE /api/meetings/:id`
**Soft delete meeting**

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "Meeting deleted successfully"
  }
}
```

---

## 👥 **Participant Endpoints**

### `GET /api/participants`
**List all participants with search**

**Query Parameters:**
- `search`: string (searches name and email)
- `limit`: integer (default: 50)

### `POST /api/participants`
**Create new participant**

### `PUT /api/participants/:id`
**Update participant information**

---

## 🏷️ **Tag Endpoints**

### `GET /api/tags`
**List all available tags**

### `POST /api/tags`
**Create new tag**

### `PUT /api/tags/:id`
**Update tag**

### `DELETE /api/tags/:id`
**Delete tag**

---

## 📊 **Analytics Endpoints**

### `GET /api/analytics/dashboard`
**Get dashboard statistics**

**Response:**
```json
{
  "success": true,
  "data": {
    "total_meetings": 45,
    "meetings_this_month": 12,
    "total_participants": 25,
    "average_meeting_duration": 35,
    "most_common_meeting_type": "team_standup",
    "recent_meetings": [...],
    "meeting_types_breakdown": {...},
    "monthly_meeting_trend": [...]
  }
}
```

---

## 🔍 **Search Endpoints**

### `GET /api/search`
**Global search across meetings**

**Query Parameters:**
- `q`: string (required) - search query
- `type`: string (optional) - "meetings" | "participants" | "all"
- `limit`: integer (default: 20)

---

## 📤 **Export Endpoints**

### `GET /api/meetings/:id/export`
**Export meeting data**

**Query Parameters:**
- `format`: string - "json" | "pdf" | "txt"
- `include_transcript`: boolean (default: true)
- `include_summary`: boolean (default: true)

### `POST /api/export/bulk`
**Bulk export meetings**

**Request Body:**
```json
{
  "meeting_ids": ["uuid1", "uuid2"],
  "format": "json",
  "include_transcript": true,
  "include_summary": true
}
```
