import OpenAI from 'openai';
import { OpenAIConfig, ApiError } from '@/types/api';

// Initialize OpenAI client
const getOpenAIClient = (): OpenAI => {
  const apiKey = process.env.OPENAI_API_KEY;
  
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY environment variable is not set');
  }

  return new OpenAI({
    apiKey: apiKey,
  });
};

// Get OpenAI configuration from environment variables
export const getOpenAIConfig = (): OpenAIConfig => {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || 'gpt-4';
  const maxTokens = parseInt(process.env.MAX_SUMMARY_TOKENS || '150', 10);

  if (!apiKey) {
    throw new Error('OPENAI_API_KEY environment variable is not set');
  }

  return {
    apiKey,
    model,
    maxTokens,
  };
};

// Generate summary using OpenAI
export const generateSummary = async (text: string): Promise<string> => {
  try {
    const client = getOpenAIClient();
    const config = getOpenAIConfig();

    const completion = await client.chat.completions.create({
      model: config.model,
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that creates concise, accurate summaries of text. Focus on the main points and key information while maintaining clarity and readability.',
        },
        {
          role: 'user',
          content: `Please provide a concise summary of the following text:\n\n${text}`,
        },
      ],
      max_tokens: config.maxTokens,
      temperature: 0.3,
    });

    const summary = completion.choices[0]?.message?.content?.trim();

    if (!summary) {
      throw new Error('No summary generated from OpenAI');
    }

    return summary;
  } catch (error) {
    console.error('OpenAI API error:', error);
    
    if (error instanceof Error) {
      // Handle specific OpenAI errors
      if (error.message.includes('rate limit')) {
        const apiError: ApiError = {
          message: 'Rate limit exceeded. Please try again later.',
          statusCode: 429,
          type: 'rate_limit',
        };
        throw apiError;
      }
      
      if (error.message.includes('API key')) {
        const apiError: ApiError = {
          message: 'Invalid API key configuration.',
          statusCode: 401,
          type: 'openai',
        };
        throw apiError;
      }
    }

    // Generic OpenAI error
    const apiError: ApiError = {
      message: 'Failed to generate summary. Please try again.',
      statusCode: 500,
      type: 'openai',
    };
    throw apiError;
  }
};
