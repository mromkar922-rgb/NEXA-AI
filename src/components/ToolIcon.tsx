import {
  AlignLeft,
  FileText,
  Hash,
  Mail,
  MessageSquare,
  PlaySquare,
  RefreshCw,
} from 'lucide-react';
import type { ToolIconName } from '../data/tools';

interface ToolIconProps {
  name: ToolIconName;
  className?: string;
}

export function ToolIcon({ name, className = 'h-5 w-5' }: ToolIconProps) {
  switch (name) {
    case 'file-text':
      return <FileText className={className} aria-hidden="true" />;
    case 'align-left':
      return <AlignLeft className={className} aria-hidden="true" />;
    case 'message-square':
      return <MessageSquare className={className} aria-hidden="true" />;
    case 'hash':
      return <Hash className={className} aria-hidden="true" />;
    case 'play-square':
      return <PlaySquare className={className} aria-hidden="true" />;
    case 'mail':
      return <Mail className={className} aria-hidden="true" />;
    case 'refresh-cw':
      return <RefreshCw className={className} aria-hidden="true" />;
  }
}
