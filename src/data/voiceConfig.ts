export type VoiceLanguageCode = 'en' | 'hi' | 'mr';

export type VoiceAssistantState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking';

export interface VoiceLanguageOption {
  code: VoiceLanguageCode;
  label: string;
  nativeLabel: string;
  bcp47: string;
  speechHint: string;
  placeholder: string;
  readyLabel: string;
  listeningLabel: string;
  thinkingLabel: string;
  speakingLabel: string;
  micPermissionHint: string;
  suggestions: string[];
}

export interface VoiceMessage {
  id: string;
  role: 'user' | 'assistant' | 'notice';
  text: string;
  language: VoiceLanguageCode;
  createdAt: string;
  audioDataUrl?: string;
  source?: 'voice' | 'text';
}

export interface VoiceConversation {
  id: string;
  title: string;
  language: VoiceLanguageCode;
  createdAt: string;
  updatedAt: string;
  messages: VoiceMessage[];
}

export const VOICE_LANGUAGES: VoiceLanguageOption[] = [
  {
    code: 'en',
    label: 'English',
    nativeLabel: 'English',
    bcp47: 'en-US',
    speechHint: 'Speak or type in English',
    placeholder: 'Type your message instead of speaking...',
    readyLabel: 'Ready to listen',
    listeningLabel: 'Listening... tap to stop',
    thinkingLabel: 'Thinking...',
    speakingLabel: 'Speaking... tap mic to interrupt',
    micPermissionHint: 'Browser will ask for microphone permission when you tap the mic.',
    suggestions: [
      'Summarize three tips for focused deep work.',
      'Draft a polite follow-up email for a client meeting.',
      'Explain how cloud APIs keep secret keys safe.',
    ],
  },
  {
    code: 'hi',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    bcp47: 'hi-IN',
    speechHint: 'हिन्दी में बोलें या लिखें',
    placeholder: 'बोलने के बजाय अपना संदेश यहाँ लिखें...',
    readyLabel: 'सुनने के लिए तैयार',
    listeningLabel: 'सुन रहे हैं... रोकने के लिए टैप करें',
    thinkingLabel: 'सोच रहे हैं...',
    speakingLabel: 'बोल रहे हैं... बीच में पूछने के लिए माइक टैप करें',
    micPermissionHint: 'माइक दबाने पर आपका ब्राउज़र माइक्रोफ़ोन की अनुमति माँगेगा।',
    suggestions: [
      'समय प्रबंधन के तीन आसान तरीके बताइए।',
      'क्लाइंट को भेजने के लिए एक विनम्र ईमेल लिखिए।',
      'सुबह की उत्पादक दिनचर्या कैसे बनाएं?',
    ],
  },
  {
    code: 'mr',
    label: 'Marathi',
    nativeLabel: 'मराठी',
    bcp47: 'mr-IN',
    speechHint: 'मराठीत बोला किंवा लिहा',
    placeholder: 'बोलण्याऐवजी तुमचा संदेश इथे लिहा...',
    readyLabel: 'ऐकण्यासाठी तयार',
    listeningLabel: 'ऐकत आहे... थांबवण्यासाठी टॅप करा',
    thinkingLabel: 'विचार करत आहे...',
    speakingLabel: 'बोलत आहे... नवीन प्रश्न विचारण्यासाठी माइक टॅप करा',
    micPermissionHint: 'माइक दाबल्यावर ब्राउझर मायक्रोफोनची परवानगी मागेल.',
    suggestions: [
      'कामावर लक्ष केंद्रित करण्याचे तीन उपाय सांगा.',
      'ग्राहकाला पाठवण्यासाठी नम्र फॉलो-अप ईमेल तयार करा.',
      'दैनिक वेळेचे नियोजन कसे करावे?',
    ],
  },
];

export const VOICE_LANGUAGE_MAP: Record<VoiceLanguageCode, VoiceLanguageOption> = {
  en: VOICE_LANGUAGES[0],
  hi: VOICE_LANGUAGES[1],
  mr: VOICE_LANGUAGES[2],
};

export const MAX_VOICE_MESSAGE_CHARS = 2000;
export const MAX_HISTORY_MESSAGES = 24;
export const MAX_STORED_CONVERSATIONS = 20;
