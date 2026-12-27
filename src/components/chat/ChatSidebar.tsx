import {
  AudioLines,
  ChevronDown,
  ChevronRight,
  MessageSquarePlus,
  Moon,
  PanelLeftClose,
  Pencil,
  Search,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { TOOLS } from '../../data/tools';
import type { NexaTheme } from '../../hooks/useTheme';
import {
  filterConversations,
  groupConversationsByDate,
  type ChatConversation,
} from '../../utils/chatLogic';
import { NexaLogo } from '../NexaLogo';
import { ToolIcon } from '../ToolIcon';

interface ChatSidebarProps {
  conversations: ChatConversation[];
  activeId: string;
  activeToolId: string | null;
  theme: NexaTheme;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onCollapseDesktop: () => void;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onRenameConversation: (id: string, title: string) => void;
  onDeleteConversation: (id: string) => void;
  onClearAllChats: () => void;
  onSelectToolMode: (toolId: string | null) => void;
  onOpenVoiceMode: () => void;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
}

export function ChatSidebar({
  conversations,
  activeId,
  activeToolId,
  theme,
  mobileOpen,
  onCloseMobile,
  onCollapseDesktop,
  onNewChat,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
  onClearAllChats,
  onSelectToolMode,
  onOpenVoiceMode,
  onToggleTheme,
  onNavigate,
}: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [toolsExpanded, setToolsExpanded] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const visibleGroups = useMemo(() => {
    const withMessages = conversations.filter((c) => c.messages.length > 0);
    const filtered = filterConversations(withMessages, searchQuery);
    return groupConversationsByDate(filtered);
  }, [conversations, searchQuery]);

  const startRename = (conv: ChatConversation) => {
    setEditingId(conv.id);
    setEditingValue(conv.title);
  };

  const commitRename = () => {
    if (editingId && editingValue.trim()) {
      onRenameConversation(editingId, editingValue.trim());
    }
    setEditingId(null);
    setEditingValue('');
  };

  const sidebarInner = (
    <div
      className="flex h-full flex-col border-r"
      style={{
        backgroundColor: 'var(--bg-sidebar)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Brand header */}
      <div className="flex h-14 items-center justify-between px-3.5">
        <button
          type="button"
          onClick={() => {
            onSelectToolMode(null);
            onNewChat();
            onCloseMobile();
          }}
          className="cursor-pointer rounded-lg px-1 py-1"
          aria-label="NEXA AI New chat"
        >
          <NexaLogo compact />
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onCollapseDesktop}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="hidden h-8 w-8 items-center justify-center rounded-lg transition-colors lg:inline-flex cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg lg:hidden cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Primary actions */}
      <div className="space-y-2 px-3 pb-2">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="flex h-10 w-full items-center justify-between rounded-xl border px-3 text-sm font-medium transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'var(--border-accent)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--border-subtle)';
          }}
        >
          <span className="inline-flex items-center gap-2.5">
            <MessageSquarePlus className="h-4 w-4" style={{ color: 'var(--accent-brass)' }} aria-hidden="true" />
            New chat
          </span>
          <span className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
            ⌘K
          </span>
        </button>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats..."
            aria-label="Search chats"
            className="h-9 w-full rounded-xl border pl-8 pr-3 text-xs outline-none transition-colors"
            style={{
              backgroundColor: 'transparent',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
        </div>
      </div>

      {/* Scrollable body: Tool modes + History */}
      <div className="nexa-scrollbar flex-1 overflow-y-auto px-2.5 py-2 space-y-5">
        {/* Voice & Tool Modes */}
        <div>
          <button
            type="button"
            onClick={() => {
              onOpenVoiceMode();
              onCloseMobile();
            }}
            className="mb-1.5 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors cursor-pointer"
            style={{ color: 'var(--text-primary)' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <AudioLines className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-mint)' }} aria-hidden="true" />
            <span>Voice Mode</span>
          </button>

          <button
            type="button"
            onClick={() => setToolsExpanded((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            aria-expanded={toolsExpanded}
          >
            <span>Specialized Tools</span>
            {toolsExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          {toolsExpanded && (
            <ul className="mt-1 space-y-0.5">
              {TOOLS.map((tool) => {
                const isActive = activeToolId === tool.id;
                return (
                  <li key={tool.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectToolMode(isActive ? null : tool.id);
                        onCloseMobile();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors cursor-pointer"
                      style={{
                        backgroundColor: isActive ? 'var(--bg-accent-soft)' : 'transparent',
                        color: isActive ? 'var(--accent-brass)' : 'var(--text-secondary)',
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) e.currentTarget.style.backgroundColor = 'var(--bg-surface-hover)';
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      <ToolIcon name={tool.iconName} className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{tool.shortName}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Date-grouped chat history */}
        <div className="space-y-4">
          {visibleGroups.length === 0 ? (
            <p className="px-2.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              {searchQuery.trim()
                ? 'No matching chats found.'
                : 'Your conversations will appear here.'}
            </p>
          ) : (
            visibleGroups.map((group) => (
              <div key={group.label}>
                <p
                  className="mb-1 px-2.5 text-[11px] font-medium"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {group.label}
                </p>
                <ul className="space-y-0.5">
                  {group.items.map((conv) => {
                    const isActive = conv.id === activeId;
                    const isEditing = editingId === conv.id;
                    return (
                      <li
                        key={conv.id}
                        className="group relative flex items-center rounded-lg transition-colors"
                        style={{
                          backgroundColor: isActive ? 'var(--bg-surface-hover)' : 'transparent',
                        }}
                      >
                        {isEditing ? (
                          <input
                            type="text"
                            value={editingValue}
                            autoFocus
                            onChange={(e) => setEditingValue(e.target.value)}
                            onBlur={commitRename}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitRename();
                              if (e.key === 'Escape') {
                                setEditingId(null);
                                setEditingValue('');
                              }
                            }}
                            className="h-8 w-full rounded-lg border bg-transparent px-2.5 text-[13px] outline-none"
                            style={{
                              borderColor: 'var(--border-accent)',
                              color: 'var(--text-primary)',
                            }}
                          />
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectConversation(conv.id);
                                onCloseMobile();
                              }}
                              className="min-w-0 flex-1 truncate px-2.5 py-1.5 text-left text-[13px] cursor-pointer"
                              style={{
                                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                              }}
                              title={conv.title}
                            >
                              {conv.title}
                            </button>
                            <div className="flex shrink-0 items-center gap-0.5 pr-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={() => startRename(conv)}
                                aria-label={`Rename ${conv.title}`}
                                className="inline-flex h-6 w-6 items-center justify-center rounded-md cursor-pointer"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                <Pencil className="h-3 w-3" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteConversation(conv.id)}
                                aria-label={`Delete ${conv.title}`}
                                className="inline-flex h-6 w-6 items-center justify-center rounded-md cursor-pointer"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Footer utility controls */}
      <div
        className="space-y-2 border-t px-3 py-3"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            {theme === 'obsidian' ? (
              <>
                <Sun className="h-3.5 w-3.5" style={{ color: 'var(--accent-brass)' }} aria-hidden="true" />
                Ivory Theme
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" style={{ color: 'var(--accent-brass)' }} aria-hidden="true" />
                Obsidian Theme
              </>
            )}
          </button>

          {conversations.some((c) => c.messages.length > 0) && (
            <button
              type="button"
              onClick={() => {
                if (!confirmClear) {
                  setConfirmClear(true);
                  setTimeout(() => setConfirmClear(false), 3000);
                } else {
                  setConfirmClear(false);
                  onClearAllChats();
                }
              }}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer"
              style={{
                borderColor: confirmClear ? 'var(--accent-danger)' : 'var(--border-subtle)',
                color: confirmClear ? 'var(--accent-danger)' : 'var(--text-muted)',
              }}
              title="Clear all chats"
            >
              {confirmClear ? 'Confirm' : 'Clear'}
            </button>
          )}
        </div>

        <nav
          aria-label="Platform links"
          className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-[11px]"
          style={{ color: 'var(--text-muted)' }}
        >
          {[
            { label: 'About', path: '/about' },
            { label: 'Contact', path: '/contact' },
            { label: 'Privacy', path: '/privacy-policy' },
            { label: 'Terms', path: '/terms' },
          ].map((link) => (
            <a
              key={link.path}
              href={link.path}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(link.path);
                onCloseMobile();
              }}
              className="transition-colors hover:underline"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden h-full w-[268px] shrink-0 lg:block" aria-label="Chat sidebar">
        {sidebarInner}
      </aside>

      {/* Mobile slide-over */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Chat navigation"
        >
          <div
            className="absolute inset-0 bg-black/55 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative h-full w-[280px] max-w-[85vw]">{sidebarInner}</div>
        </div>
      )}
    </>
  );
}
