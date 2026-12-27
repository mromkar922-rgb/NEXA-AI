import type { ToolCategory, ToolDefinition } from '../data/tools.ts';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface ContactFormInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof ContactFormInput, string>>;
}

export interface TextMetrics {
  words: number;
  characters: number;
}

export function filterTools(
  tools: ToolDefinition[],
  query: string,
  category: 'All' | ToolCategory,
): ToolDefinition[] {
  const normalizedQuery = query.trim().toLowerCase();

  return tools.filter((tool) => {
    const matchesCategory = category === 'All' || tool.category === category;
    if (!matchesCategory) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const haystack = [
      tool.name,
      tool.shortName,
      tool.category,
      tool.categorySubtitle,
      tool.description,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function getDefaultOptions(tool: ToolDefinition): Record<string, string> {
  const defaults: Record<string, string> = {};
  for (const option of tool.options) {
    defaults[option.id] = option.defaultValue;
  }
  return defaults;
}

export function sanitizeToolOptions(
  tool: ToolDefinition,
  rawOptions: Record<string, unknown> | undefined,
): Record<string, string> {
  const sanitized = getDefaultOptions(tool);
  if (!rawOptions || typeof rawOptions !== 'object') {
    return sanitized;
  }
  for (const option of tool.options) {
    const candidate = rawOptions[option.id];
    if (
      typeof candidate === 'string' &&
      option.choices.some((choice) => choice.value === candidate)
    ) {
      sanitized[option.id] = candidate;
    }
  }
  return sanitized;
}

export function validateToolInput(
  tool: ToolDefinition,
  inputText: string,
  options?: Record<string, unknown>,
): ValidationResult {
  if (typeof inputText !== 'string') {
    return { valid: false, error: 'Please enter text before generating.' };
  }
  const trimmed = inputText.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: `Please provide input for ${tool.name} before clicking Generate.`,
    };
  }
  if (trimmed.length < tool.minChars) {
    return {
      valid: false,
      error: `Please enter at least ${tool.minChars} characters so the request has enough context.`,
    };
  }
  if (trimmed.length > tool.maxChars) {
    return {
      valid: false,
      error: `Input exceeds the ${tool.maxChars.toLocaleString()} character limit. Please shorten your text.`,
    };
  }
  if (options && typeof options === 'object') {
    for (const option of tool.options) {
      const value = options[option.id];
      if (
        value !== undefined &&
        (typeof value !== 'string' ||
          !option.choices.some((choice) => choice.value === value))
      ) {
        return {
          valid: false,
          error: `Selected value for "${option.label}" is invalid.`,
        };
      }
    }
  }
  return { valid: true };
}

export function buildStructuredPrompt(
  tool: ToolDefinition,
  inputText: string,
  options: Record<string, string>,
): string {
  const trimmed = inputText.trim();
  const lines: string[] = [`Task: ${tool.name}`];

  for (const option of tool.options) {
    const selectedValue = options[option.id] ?? option.defaultValue;
    const match = option.choices.find((c) => c.value === selectedValue);
    lines.push(`${option.label}: ${match ? match.label : selectedValue}`);
  }

  lines.push('', 'User Input:', trimmed);
  return lines.join('\n');
}

export function countWordsAndChars(text: string): TextMetrics {
  const trimmed = text.trim();
  return {
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    characters: text.length,
  };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateContactForm(
  form: ContactFormInput,
): ContactValidationResult {
  const errors: Partial<Record<keyof ContactFormInput, string>> = {};
  const name = form.name.trim();
  const email = form.email.trim();
  const subject = form.subject.trim();
  const message = form.message.trim();

  if (name.length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  } else if (name.length > 100) {
    errors.name = 'Name must be 100 characters or fewer.';
  }

  if (!email) {
    errors.email = 'Please enter your email address.';
  } else if (!EMAIL_PATTERN.test(email) || email.length > 160) {
    errors.email = 'Please enter a valid email address.';
  }

  if (subject.length < 3) {
    errors.subject = 'Please add a short subject (at least 3 characters).';
  } else if (subject.length > 140) {
    errors.subject = 'Subject must be 140 characters or fewer.';
  }

  if (message.length < 15) {
    errors.message = 'Please enter a message of at least 15 characters.';
  } else if (message.length > 3000) {
    errors.message = 'Message must be 3,000 characters or fewer.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
