# API Usage Examples

This document provides detailed examples of how to use the AI Summarizer API.

## Basic Usage

### Simple Text Summary

```bash
curl -X POST http://localhost:3000/api/summary \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Artificial intelligence (AI) is intelligence demonstrated by machines, in contrast to the natural intelligence displayed by humans and animals. Leading AI textbooks define the field as the study of intelligent agents: any device that perceives its environment and takes actions that maximize its chance of successfully achieving its goals. Colloquially, the term artificial intelligence is often used to describe machines that mimic cognitive functions that humans associate with the human mind, such as learning and problem solving."
  }'
```

**Response:**
```json
{
  "summary": "Artificial intelligence (AI) refers to machine-demonstrated intelligence that contrasts with natural intelligence in humans and animals. It involves the study of intelligent agents that perceive their environment and take goal-maximizing actions, often mimicking human cognitive functions like learning and problem-solving.",
  "originalLength": 456,
  "summaryLength": 234,
  "compressionRatio": 49
}
```

### JavaScript/TypeScript Example

```typescript
interface SummaryRequest {
  text: string;
}

interface SummaryResponse {
  summary: string;
  originalLength: number;
  summaryLength: number;
  compressionRatio: number;
}

async function summarizeText(text: string): Promise<SummaryResponse> {
  const response = await fetch('/api/summary', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to generate summary');
  }

  return response.json();
}

// Usage
try {
  const result = await summarizeText("Your long text here...");
  console.log("Summary:", result.summary);
  console.log("Compression:", result.compressionRatio + "%");
} catch (error) {
  console.error("Error:", error.message);
}
```

### Python Example

```python
import requests
import json

def summarize_text(text):
    url = "http://localhost:3000/api/summary"
    headers = {"Content-Type": "application/json"}
    data = {"text": text}
    
    response = requests.post(url, headers=headers, json=data)
    
    if response.status_code == 200:
        return response.json()
    else:
        error_data = response.json()
        raise Exception(f"Error {response.status_code}: {error_data['message']}")

# Usage
try:
    result = summarize_text("Your long text here...")
    print(f"Summary: {result['summary']}")
    print(f"Compression: {result['compressionRatio']}%")
except Exception as e:
    print(f"Error: {e}")
```

## Error Handling Examples

### Validation Errors

**Request with empty text:**
```json
{
  "text": ""
}
```

**Response (400):**
```json
{
  "error": "validation",
  "message": "Text cannot be empty",
  "statusCode": 400
}
```

**Request with text too short:**
```json
{
  "text": "Hi"
}
```

**Response (400):**
```json
{
  "error": "validation",
  "message": "Text must be at least 10 characters long",
  "statusCode": 400
}
```

### Rate Limit Error

**Response (429):**
```json
{
  "error": "rate_limit",
  "message": "Rate limit exceeded. Please try again later.",
  "statusCode": 429
}
```

### Server Error

**Response (500):**
```json
{
  "error": "openai",
  "message": "Failed to generate summary. Please try again.",
  "statusCode": 500
}
```

## Advanced Usage

### With Retry Logic

```typescript
async function summarizeWithRetry(
  text: string, 
  maxRetries: number = 3
): Promise<SummaryResponse> {
  let lastError: Error;

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await summarizeText(text);
    } catch (error) {
      lastError = error as Error;
      
      // Don't retry on validation errors
      if (error.message.includes('validation')) {
        throw error;
      }
      
      // Wait before retrying (exponential backoff)
      if (i < maxRetries - 1) {
        await new Promise(resolve => 
          setTimeout(resolve, 1000 * Math.pow(2, i))
        );
      }
    }
  }

  throw lastError!;
}
```

### Batch Processing

```typescript
async function summarizeMultiple(texts: string[]): Promise<SummaryResponse[]> {
  const results: SummaryResponse[] = [];
  
  for (const text of texts) {
    try {
      const result = await summarizeText(text);
      results.push(result);
      
      // Add delay to respect rate limits
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      console.error(`Failed to summarize text: ${error.message}`);
      // Continue with next text
    }
  }
  
  return results;
}
```

## Testing the API

### Using curl

```bash
# Test successful request
curl -X POST http://localhost:3000/api/summary \
  -H "Content-Type: application/json" \
  -d '{"text": "This is a test text that is long enough to be summarized by the AI system."}'

# Test validation error
curl -X POST http://localhost:3000/api/summary \
  -H "Content-Type: application/json" \
  -d '{"text": ""}'

# Test unsupported method
curl -X GET http://localhost:3000/api/summary
```

### Using Postman

1. **Method**: POST
2. **URL**: `http://localhost:3000/api/summary`
3. **Headers**: 
   - `Content-Type: application/json`
4. **Body** (raw JSON):
   ```json
   {
     "text": "Your text to summarize here..."
   }
   ```

## Performance Considerations

- **Text Length**: Optimal range is 100-5,000 characters
- **Rate Limits**: OpenAI has rate limits based on your plan
- **Response Time**: Typically 2-10 seconds depending on text length
- **Caching**: Consider implementing caching for repeated requests

## Security Notes

- API key is server-side only and never exposed to clients
- Input validation prevents malicious content
- Rate limiting helps prevent abuse
- HTTPS recommended for production deployments
