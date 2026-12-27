export type ToolCategory = 'Writing' | 'Social Media' | 'Video' | 'Email';

export type ToolIconName =
  | 'file-text'
  | 'align-left'
  | 'message-square'
  | 'hash'
  | 'play-square'
  | 'mail'
  | 'refresh-cw';

export interface ToolOptionDef {
  id: string;
  label: string;
  choices: { value: string; label: string }[];
  defaultValue: string;
}

export interface ToolDefinition {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  category: ToolCategory;
  categorySubtitle: string;
  iconName: ToolIconName;
  popular: boolean;
  description: string;
  seoTitle: string;
  seoDescription: string;
  inputLabel: string;
  inputPlaceholder: string;
  sampleInput: string;
  minChars: number;
  maxChars: number;
  options: ToolOptionDef[];
  systemInstruction: string;
  outputLabel: string;
  outputEmptyHint: string;
  tips: string[];
}

export const TOOL_CATEGORIES: ('All' | ToolCategory)[] = [
  'All',
  'Writing',
  'Social Media',
  'Video',
  'Email',
];

export const TOOLS: ToolDefinition[] = [
  {
    id: 'ai-text-generator',
    slug: 'ai-text-generator',
    name: 'AI Text Generator',
    shortName: 'Text Generator',
    category: 'Writing',
    categorySubtitle: 'Long & short-form drafting',
    iconName: 'file-text',
    popular: true,
    description:
      'Draft structured articles, product descriptions, outlines, and explanations from a focused prompt.',
    seoTitle: 'AI Text Generator – NEXA AI',
    seoDescription:
      'Structure and draft articles, outlines, and product copy with tone and length controls using the NEXA AI Text Generator.',
    inputLabel: 'What would you like to write?',
    inputPlaceholder:
      'Describe your topic, audience, and key points you want covered...',
    sampleInput:
      'Write a clear product introduction for a minimalist desk lamp designed for remote engineers. Highlight adjustable warm-to-cool color temperature, flicker-free optics, and solid anodized aluminum build.',
    minChars: 12,
    maxChars: 4000,
    options: [
      {
        id: 'tone',
        label: 'Tone',
        choices: [
          { value: 'professional', label: 'Professional' },
          { value: 'conversational', label: 'Conversational' },
          { value: 'persuasive', label: 'Persuasive' },
          { value: 'informative', label: 'Informative' },
        ],
        defaultValue: 'professional',
      },
      {
        id: 'length',
        label: 'Length',
        choices: [
          { value: 'short', label: 'Short (~120 words)' },
          { value: 'medium', label: 'Medium (~300 words)' },
          { value: 'detailed', label: 'Detailed (~600 words)' },
        ],
        defaultValue: 'medium',
      },
      {
        id: 'format',
        label: 'Format',
        choices: [
          { value: 'paragraphs', label: 'Paragraphs' },
          { value: 'outline', label: 'Structured outline' },
          { value: 'bullets', label: 'Key bullet points' },
        ],
        defaultValue: 'paragraphs',
      },
    ],
    systemInstruction:
      'You are a precise editorial writer. Produce clear, well-structured, original text tailored strictly to the requested tone, length, and format without filler intros or meta commentary.',
    outputLabel: 'Generated text',
    outputEmptyHint:
      'Your drafted text will appear here once a live Gemini backend is connected.',
    tips: [
      'Mention your target reader for more focused vocabulary.',
      'List 2–3 concrete facts or points to include in the draft.',
      'Use "Structured outline" before writing longer pieces.',
    ],
  },
  {
    id: 'ai-text-summarizer',
    slug: 'ai-text-summarizer',
    name: 'AI Text Summarizer',
    shortName: 'Text Summarizer',
    category: 'Writing',
    categorySubtitle: 'Concise note extraction',
    iconName: 'align-left',
    popular: true,
    description:
      'Distill lengthy articles, meeting transcripts, and research notes into clear takeaways.',
    seoTitle: 'AI Text Summarizer – NEXA AI',
    seoDescription:
      'Condense long articles, reports, and notes into crisp bullet summaries or concise abstracts with the NEXA AI Text Summarizer.',
    inputLabel: 'Paste the text to summarize',
    inputPlaceholder:
      'Paste an article, report excerpt, meeting notes, or research summary...',
    sampleInput:
      'Quarterly product planning review: Teams aligned on three priorities for the upcoming cycle. First, reducing onboarding friction by cutting initial setup from seven steps to three and adding clearer empty-state guidance. Second, improving document export reliability after customer reports of formatting drift on large tables. Third, publishing updated developer documentation alongside webhook retry examples. Engineering will deliver the onboarding redesign in week four, while QA audits export edge cases in parallel.',
    minChars: 40,
    maxChars: 12000,
    options: [
      {
        id: 'length',
        label: 'Summary length',
        choices: [
          { value: 'brief', label: 'Brief (2–3 sentences)' },
          { value: 'standard', label: 'Standard (1 short paragraph)' },
          { value: 'comprehensive', label: 'Comprehensive' },
        ],
        defaultValue: 'standard',
      },
      {
        id: 'format',
        label: 'Output style',
        choices: [
          { value: 'bullets', label: 'Bullet takeaways' },
          { value: 'paragraph', label: 'Executive paragraph' },
          { value: 'action-items', label: 'Key decisions & actions' },
        ],
        defaultValue: 'bullets',
      },
    ],
    systemInstruction:
      'You are an accurate research summarizer. Capture only facts stated in the source text with zero hallucinations, formatted cleanly as requested.',
    outputLabel: 'Summary output',
    outputEmptyHint:
      'Your condensed summary will appear here once a live Gemini backend is connected.',
    tips: [
      'Paste complete sections so key context is preserved.',
      'Choose "Key decisions & actions" for team meeting transcripts.',
      'Review summarized numbers and names against the source.',
    ],
  },
  {
    id: 'social-media-caption-generator',
    slug: 'social-media-caption-generator',
    name: 'Social Media Caption Generator',
    shortName: 'Caption Generator',
    category: 'Social Media',
    categorySubtitle: 'Platform-ready post copy',
    iconName: 'message-square',
    popular: false,
    description:
      'Prepare engaging captions adapted to LinkedIn, Instagram, X, and Threads formatting conventions.',
    seoTitle: 'Social Media Caption Generator – NEXA AI',
    seoDescription:
      'Craft platform-specific social media captions with tone controls and optional call-to-action lines using NEXA AI.',
    inputLabel: 'Describe your post or announcement',
    inputPlaceholder:
      'Share what the post is about, who it is for, and the takeaway you want readers to remember...',
    sampleInput:
      'Launching our redesigned weekend photography workshop in Portland. Small group of 12 people, hands-on lighting walk at golden hour, followed by an editing critique session.',
    minChars: 12,
    maxChars: 2000,
    options: [
      {
        id: 'platform',
        label: 'Platform',
        choices: [
          { value: 'instagram', label: 'Instagram' },
          { value: 'linkedin', label: 'LinkedIn' },
          { value: 'x', label: 'X (Twitter)' },
          { value: 'threads', label: 'Threads' },
        ],
        defaultValue: 'linkedin',
      },
      {
        id: 'tone',
        label: 'Tone',
        choices: [
          { value: 'friendly', label: 'Friendly' },
          { value: 'professional', label: 'Professional' },
          { value: 'witty', label: 'Witty' },
          { value: 'minimal', label: 'Minimal' },
        ],
        defaultValue: 'friendly',
      },
      {
        id: 'cta',
        label: 'Call to action',
        choices: [
          { value: 'question', label: 'Ask a question' },
          { value: 'link', label: 'Direct to link' },
          { value: 'none', label: 'No CTA' },
        ],
        defaultValue: 'question',
      },
    ],
    systemInstruction:
      'You write natural, platform-native social captions without cliché hype phrases or excessive emoji clutter. Respect platform character norms and pacing.',
    outputLabel: 'Caption drafts',
    outputEmptyHint:
      'Your platform-ready captions will appear here once a live Gemini backend is connected.',
    tips: [
      'Include the single most concrete detail (date, result, or insight).',
      'Pick LinkedIn for structured storytelling or X for crisp takes.',
      'Pair the output with the Hashtag Generator for discovery.',
    ],
  },
  {
    id: 'hashtag-generator',
    slug: 'hashtag-generator',
    name: 'Hashtag Generator',
    shortName: 'Hashtag Generator',
    category: 'Social Media',
    categorySubtitle: 'Grouped topic discovery',
    iconName: 'hash',
    popular: false,
    description:
      'Generate balanced sets of broad, niche, and community hashtags tailored to your post topic.',
    seoTitle: 'Hashtag Generator – NEXA AI',
    seoDescription:
      'Build focused groups of broad and niche hashtags by platform and topic with the NEXA AI Hashtag Generator.',
    inputLabel: 'Post topic or keywords',
    inputPlaceholder:
      'Enter the main topic, niche, and audience location if relevant...',
    sampleInput:
      'Home espresso brewing guide covering burr grinder settings, extraction time, and dialing in light roast beans for beginners.',
    minChars: 6,
    maxChars: 1000,
    options: [
      {
        id: 'platform',
        label: 'Platform',
        choices: [
          { value: 'instagram', label: 'Instagram' },
          { value: 'linkedin', label: 'LinkedIn' },
          { value: 'tiktok', label: 'TikTok' },
          { value: 'youtube', label: 'YouTube Shorts' },
        ],
        defaultValue: 'instagram',
      },
      {
        id: 'count',
        label: 'Tag count',
        choices: [
          { value: '5', label: '5 focused tags' },
          { value: '12', label: '12 balanced tags' },
          { value: '20', label: '20 full set' },
        ],
        defaultValue: '12',
      },
      {
        id: 'mix',
        label: 'Tag mix',
        choices: [
          { value: 'balanced', label: 'Broad + niche mix' },
          { value: 'niche', label: 'Specific niche only' },
          { value: 'broad', label: 'High-level topics' },
        ],
        defaultValue: 'balanced',
      },
    ],
    systemInstruction:
      'You curate clean, relevant, spam-free hashtags grouped into broad, niche, and community buckets matching the requested platform and count.',
    outputLabel: 'Hashtag suggestions',
    outputEmptyHint:
      'Your grouped hashtag set will appear here once a live Gemini backend is connected.',
    tips: [
      'Avoid generic filler tags; combine topic + audience terms.',
      'Use 3–5 focused tags on LinkedIn and more selective grouping on Instagram.',
      'Remove unrelated tags before publishing.',
    ],
  },
  {
    id: 'youtube-title-generator',
    slug: 'youtube-title-generator',
    name: 'YouTube Title Generator',
    shortName: 'YouTube Titles',
    category: 'Video',
    categorySubtitle: 'Search & click-worthy angles',
    iconName: 'play-square',
    popular: false,
    description:
      'Brainstorm clear, high-intent video title ideas optimized for readability without clickbait.',
    seoTitle: 'YouTube Title Generator – NEXA AI',
    seoDescription:
      'Generate clear, engaging YouTube video title variations tailored by style and target audience using NEXA AI.',
    inputLabel: 'Describe your video topic',
    inputPlaceholder:
      'Summarize what viewers will learn or see, and include your main search keyword...',
    sampleInput:
      'A step-by-step tutorial showing how to organize personal finances using a single monthly spreadsheet without paid budgeting apps.',
    minChars: 10,
    maxChars: 1500,
    options: [
      {
        id: 'style',
        label: 'Title style',
        choices: [
          { value: 'how-to', label: 'How-to & tutorial' },
          { value: 'curiosity', label: 'Curiosity angle' },
          { value: 'listicle', label: 'List & framework' },
          { value: 'direct', label: 'Direct & searchable' },
        ],
        defaultValue: 'how-to',
      },
      {
        id: 'count',
        label: 'Variations',
        choices: [
          { value: '5', label: '5 title ideas' },
          { value: '10', label: '10 title ideas' },
        ],
        defaultValue: '10',
      },
    ],
    systemInstruction:
      'You write sharp, honest YouTube titles under 68 characters that pair curiosity with clear viewer value. Never use all-caps shouting or misleading clickbait.',
    outputLabel: 'Title variations',
    outputEmptyHint:
      'Your video title options will appear here once a live Gemini backend is connected.',
    tips: [
      'Keep key words near the start so mobile feeds do not clip them.',
      'Aim for under 60–65 characters for clean truncation.',
      'Test two distinct angles alongside your thumbnail concept.',
    ],
  },
  {
    id: 'email-writer',
    slug: 'email-writer',
    name: 'Email Writer',
    shortName: 'Email Writer',
    category: 'Email',
    categorySubtitle: 'Subject lines & clear replies',
    iconName: 'mail',
    popular: true,
    description:
      'Compose clear outreach notes, follow-ups, client updates, and polite replies with subject lines.',
    seoTitle: 'Email Writer – NEXA AI',
    seoDescription:
      'Draft crisp professional emails, follow-ups, and client replies with matching subject lines using the NEXA AI Email Writer.',
    inputLabel: 'Context and goal of your email',
    inputPlaceholder:
      'Who are you writing to, what is the main point, and what action do you want next?',
    sampleInput:
      'Follow up with a prospective client (Maya) after our Tuesday product walkthrough. Recap that we agreed to share security docs and suggest two 20-minute call slots next week.',
    minChars: 12,
    maxChars: 3000,
    options: [
      {
        id: 'purpose',
        label: 'Email type',
        choices: [
          { value: 'follow-up', label: 'Follow-up' },
          { value: 'outreach', label: 'Introduction / outreach' },
          { value: 'reply', label: 'Reply / status update' },
          { value: 'request', label: 'Polite request' },
        ],
        defaultValue: 'follow-up',
      },
      {
        id: 'tone',
        label: 'Tone',
        choices: [
          { value: 'professional', label: 'Professional' },
          { value: 'warm', label: 'Warm & direct' },
          { value: 'concise', label: 'Executive brief' },
          { value: 'formal', label: 'Formal' },
        ],
        defaultValue: 'professional',
      },
    ],
    systemInstruction:
      'You draft clear, polite, action-oriented emails including a concise Subject line. Keep paragraphs scannable and omit robotic pleasantries.',
    outputLabel: 'Email draft',
    outputEmptyHint:
      'Your email subject line and draft body will appear here once a live Gemini backend is connected.',
    tips: [
      'State the exact next step or proposed times inside your prompt.',
      'Include the recipient’s name or role for natural phrasing.',
      'Choose "Executive brief" for busy decision makers.',
    ],
  },
  {
    id: 'ai-text-rewriter',
    slug: 'ai-text-rewriter',
    name: 'AI Text Rewriter',
    shortName: 'Text Rewriter',
    category: 'Writing',
    categorySubtitle: 'Clarity, tone & conciseness',
    iconName: 'refresh-cw',
    popular: false,
    description:
      'Refine existing drafts to improve clarity, shift tone, remove wordiness, or simplify phrasing.',
    seoTitle: 'AI Text Rewriter – NEXA AI',
    seoDescription:
      'Rewrite paragraphs for clarity, conciseness, or a different tone while preserving original meaning with NEXA AI.',
    inputLabel: 'Paste the text to rewrite',
    inputPlaceholder:
      'Paste a sentence, paragraph, or draft section you want to improve...',
    sampleInput:
      'Due to the fact that we are currently experiencing a somewhat higher volume of customer inquiries than what we typically anticipate during this time of year, our response turnaround may be delayed slightly longer than usual.',
    minChars: 15,
    maxChars: 6000,
    options: [
      {
        id: 'mode',
        label: 'Rewrite goal',
        choices: [
          { value: 'clearer', label: 'Improve clarity' },
          { value: 'concise', label: 'Make concise' },
          { value: 'formal', label: 'More formal' },
          { value: 'simpler', label: 'Simplify language' },
        ],
        defaultValue: 'concise',
      },
      {
        id: 'tone',
        label: 'Target tone',
        choices: [
          { value: 'neutral', label: 'Preserve original' },
          { value: 'confident', label: 'Confident' },
          { value: 'friendly', label: 'Friendly' },
          { value: 'diplomatic', label: 'Diplomatic' },
        ],
        defaultValue: 'neutral',
      },
    ],
    systemInstruction:
      'You rewrite the supplied text to match the requested goal and target tone while faithfully preserving all core facts and intent.',
    outputLabel: 'Rewritten text',
    outputEmptyHint:
      'Your revised version will appear here once a live Gemini backend is connected.',
    tips: [
      'Choose "Make concise" to trim filler phrases from business notes.',
      'Select "Simplify language" for public-facing documentation.',
      'Always double-check factual claims after rewriting.',
    ],
  },
];

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

export function getPopularTools(): ToolDefinition[] {
  return TOOLS.filter((t) => t.popular);
}

export function getRelatedTools(slug: string, limit = 3): ToolDefinition[] {
  const current = getToolBySlug(slug);
  if (!current) {
    return TOOLS.slice(0, limit);
  }
  const sameCategory = TOOLS.filter(
    (t) => t.slug !== slug && t.category === current.category,
  );
  const others = TOOLS.filter(
    (t) => t.slug !== slug && t.category !== current.category,
  );
  return [...sameCategory, ...others].slice(0, limit);
}
