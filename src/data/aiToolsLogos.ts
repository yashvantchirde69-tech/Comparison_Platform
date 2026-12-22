import chatgptLogo from '../assets/logos/ai-chatgpt.svg';
import geminiLogo from '../assets/logos/ai-gemini.svg';
import claudeLogo from '../assets/logos/ai-claude.svg';
import copilotLogo from '../assets/logos/ai-copilot.svg';
import perplexityLogo from '../assets/logos/ai-perplexity.svg';
import deepseekLogo from '../assets/logos/ai-deepseek.svg';
import { sanitizeUrl } from '../lib/validation';

export interface AiLogoMeta {
  src: string;
  alt: string;
  sourceNote: string;
}

/**
 * Genuine official brand vector logos bundled locally via Vite static imports.
 * Sources:
 * - ChatGPT: Wikimedia Commons (ChatGPT_logo.svg)
 * - Google Gemini, Claude, Perplexity, DeepSeek: Simple Icons official SVGs
 * - Microsoft Copilot: LobeHub static color SVG icon
 */
export const AI_LOGO_ASSETS: Record<string, AiLogoMeta> = {
  chatgpt: {
    src: chatgptLogo,
    alt: 'ChatGPT official logo',
    sourceNote: 'Wikimedia Commons',
  },
  gemini: {
    src: geminiLogo,
    alt: 'Google Gemini official logo',
    sourceNote: 'Simple Icons',
  },
  claude: {
    src: claudeLogo,
    alt: 'Claude official logo',
    sourceNote: 'Simple Icons',
  },
  copilot: {
    src: copilotLogo,
    alt: 'Microsoft Copilot official logo',
    sourceNote: 'LobeHub Static SVG',
  },
  perplexity: {
    src: perplexityLogo,
    alt: 'Perplexity AI official logo',
    sourceNote: 'Simple Icons',
  },
  deepseek: {
    src: deepseekLogo,
    alt: 'DeepSeek official logo',
    sourceNote: 'Simple Icons',
  },
};

export function resolveAiLogo(logoRef: string, fallbackName?: string): { src: string; alt: string } | null {
  const key = logoRef.trim().toLowerCase();
  if (AI_LOGO_ASSETS[key]) {
    return { src: AI_LOGO_ASSETS[key].src, alt: AI_LOGO_ASSETS[key].alt };
  }
  const safeExternal = sanitizeUrl(logoRef);
  if (safeExternal) {
    return { src: safeExternal, alt: `${fallbackName || 'AI Tool'} logo` };
  }
  return null;
}
