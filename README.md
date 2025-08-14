# AI Meeting Summarizer

A comprehensive meeting management system that uses OpenAI's GPT models to generate concise summaries of meeting transcripts and documents. Built with Next.js, TypeScript, Tailwind CSS, and Supabase for persistent data storage.

## 🚀 Features

### Core Functionality
- **Text Input**: Paste or type text directly for instant summarization
- **File Upload**: Support for multiple file formats (.txt, .pdf, .docx, .md)
- **Meeting Management**: Complete meeting transcript management with metadata
- **AI-Powered Summaries**: Uses OpenAI's GPT models for high-quality summaries
- **Database Storage**: Persistent storage with Supabase PostgreSQL

### Meeting Management
- **Meeting Upload**: Upload transcripts with comprehensive metadata
- **Participant Tracking**: Manage meeting participants with roles
- **Tag System**: Categorize meetings with customizable tags
- **Search & Filter**: Advanced search across meetings and participants
- **Analytics Dashboard**: Insights and statistics about your meetings

### User Experience
- **Dark Mode**: Toggle between light and dark themes
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Real-time Processing**: Fast and responsive summarization
- **Comprehensive Validation**: File types, sizes, and content validation
- **Error Handling**: Robust error handling with user-friendly messages

## 📁 Supported File Formats

- **Plain Text** (.txt) - Direct text processing
- **PDF Documents** (.pdf) - Extracts text from PDF files
- **Word Documents** (.docx) - Processes Microsoft Word files
- **Markdown** (.md) - Handles Markdown formatted text

## 🛠 Tech Stack

### Frontend
- **Next.js 14** - React framework with App Router
- **React** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling

### Backend & Database
- **Supabase** - PostgreSQL database with real-time capabilities
- **Next.js API Routes** - RESTful API endpoints
- **Row Level Security (RLS)** - Database security

### AI & File Processing
- **OpenAI API** - GPT models for summarization
- **pdf-parse** - PDF text extraction
- **mammoth** - DOCX file processing
- **Zod** - Runtime validation

## Prerequisites

- Node.js 18+ and npm/yarn/pnpm
- OpenAI API key ([Get one here](https://platform.openai.com/api-keys))
- Supabase account (free tier available)

## Quick Start

### 1. Clone and Install

```bash
# Clone the repository
git clone <your-repo-url>
cd ai-summarizer

# Install dependencies
npm install
# or
yarn install
# or
pnpm install
```

### 2. Environment Setup

Create a `.env.local` file in the root directory:

```env
# OpenAI Configuration
OPENAI_API_KEY=sk-your_openai_api_key_here
OPENAI_MODEL=gpt-3.5-turbo
MAX_SUMMARY_TOKENS=150

# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
DATABASE_URL=your_supabase_database_url
```

### 3. Database Setup

Run the database migration in your Supabase SQL Editor:

1. Go to your Supabase Dashboard
2. Open SQL Editor
3. Copy and paste the contents of `database-schema.sql`
4. Execute the script
5. If you encounter the file_type length error, also run `fix-file-type-length.sql`

### 4. Run the Development Server

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## API Documentation

### POST /api/summary

Generates a summary of the provided text using OpenAI GPT-4.

#### Request

```json
{
  "text": "Your text content to summarize..."
}
```

#### Response (Success)

```json
{
  "summary": "Generated summary text...",
  "originalLength": 1500,
  "summaryLength": 150,
  "compressionRatio": 90
}
```

#### Response (Error)

```json
{
  "error": "validation",
  "message": "Text cannot be empty",
  "statusCode": 400
}
```

#### Error Types

- `validation`: Input validation errors (400)
- `openai`: OpenAI API errors (500)
- `rate_limit`: Rate limit exceeded (429)
- `server`: Internal server errors (500)

### Example Usage

```javascript
const response = await fetch('/api/summary', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    text: 'Your long text here...'
  }),
});

const data = await response.json();

if (response.ok) {
  console.log('Summary:', data.summary);
} else {
  console.error('Error:', data.message);
}
```

## Configuration

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `OPENAI_API_KEY` | Your OpenAI API key | - | ✅ |
| `OPENAI_MODEL` | OpenAI model to use | `gpt-4` | ❌ |
| `MAX_SUMMARY_TOKENS` | Maximum tokens for summary | `150` | ❌ |

### Text Limits

- **Minimum**: 10 characters
- **Maximum**: 10,000 characters
- **Recommended**: 100-5,000 characters for best results

## Project Structure

```
src/
├── app/
│   ├── api/summary/
│   │   └── route.ts          # API endpoint
│   ├── globals.css           # Global styles
│   ├── layout.tsx            # Root layout
│   └── page.tsx              # Home page
├── components/
│   └── SummaryForm.tsx       # Main form component
├── lib/
│   ├── errorHandler.ts       # Error handling utilities
│   ├── openai.ts             # OpenAI integration
│   └── validation.ts         # Input validation
└── types/
    └── api.ts                # TypeScript types
```

## Development

### Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run type-check   # Run TypeScript type checking
```

### Code Quality

The project includes:

- **TypeScript**: Full type safety
- **ESLint**: Code linting with Next.js config
- **Prettier**: Code formatting (recommended)
- **Tailwind CSS**: Utility-first styling

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy automatically

### Other Platforms

The app can be deployed to any platform that supports Next.js:

- Netlify
- Railway
- Heroku
- AWS
- Google Cloud Platform

Make sure to set the environment variables in your deployment platform.

## Troubleshooting

### Common Issues

1. **"OpenAI API key not found"**
   - Ensure `.env.local` exists and contains `OPENAI_API_KEY`
   - Restart the development server after adding environment variables

2. **"Rate limit exceeded"**
   - You've exceeded OpenAI's rate limits
   - Wait a few minutes or upgrade your OpenAI plan

3. **"Network error"**
   - Check your internet connection
   - Verify OpenAI API key is valid

### Getting Help

- Check the [Next.js documentation](https://nextjs.org/docs)
- Review [OpenAI API documentation](https://platform.openai.com/docs)
- Open an issue in this repository

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

---

Built with ❤️ using Next.js, TypeScript, and OpenAI
