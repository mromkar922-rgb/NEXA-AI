export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'preview-mode',
    question: 'Are the AI tools live right now or in preview mode?',
    answer:
      'NEXA AI currently runs in preview mode without an active AI API key connected. Every tool interface, option selector, prompt preview, input validator, and copy workflow is functional, and we never display fake or pre-written AI outputs. Once a secure server-side Gemini API key is enabled, responses come directly from the backend route.',
  },
  {
    id: 'api-security',
    question: 'Are API keys ever exposed in the browser?',
    answer:
      'No. NEXA AI is architected with a dedicated Node.js and Express backend structure. Any future or configured Gemini API key lives exclusively in server-side environment variables and is called only through /api/tools/generate.',
  },
  {
    id: 'account-required',
    question: 'Do I need to create an account or pay to explore NEXA AI?',
    answer:
      'No account, login, or payment is required. You can browse all seven productivity tools, configure options, build structured prompt briefs, and copy text directly in your browser.',
  },
  {
    id: 'included-tools',
    question: 'Which tools are included in this first version?',
    answer:
      'The platform ships with seven dedicated pages: AI Text Generator, AI Text Summarizer, Social Media Caption Generator, Hashtag Generator, YouTube Title Generator, Email Writer, and AI Text Rewriter.',
  },
  {
    id: 'data-privacy',
    question: 'What happens to the text I enter into a tool?',
    answer:
      'In preview mode, your text stays in your browser tab during input editing and is sent only to your app server route when you press Generate to check backend availability and build the structured prompt. Stateless server calls disable server-side prompt retention.',
  },
  {
    id: 'mobile-support',
    question: 'Does NEXA AI work on phones and tablets?',
    answer:
      'Yes. Every page—including the homepage, tools directory, individual tool workspaces, and navigation menu—adapts cleanly across mobile, tablet, and desktop screens.',
  },
];
