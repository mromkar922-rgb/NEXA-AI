import { ChatWorkspace } from './components/chat/ChatWorkspace';
import { InfoPageShell } from './components/chat/InfoPageShell';
import { AboutPage } from './components/pages/AboutPage';
import { ContactPage } from './components/pages/ContactPage';
import { LegalPage } from './components/pages/LegalPage';
import { useBackendStatus } from './hooks/useBackendStatus';
import { useRouter } from './hooks/useRouter';
import { useTheme } from './hooks/useTheme';

export default function App() {
  const { route, navigate } = useRouter();
  const backendStatus = useBackendStatus();
  const { theme, toggleTheme } = useTheme();
  const path = route.pathname;

  if (path === '/about') {
    return (
      <InfoPageShell theme={theme} onToggleTheme={toggleTheme} onNavigate={navigate}>
        <AboutPage onNavigate={navigate} />
      </InfoPageShell>
    );
  }

  if (path === '/contact') {
    return (
      <InfoPageShell theme={theme} onToggleTheme={toggleTheme} onNavigate={navigate}>
        <ContactPage onNavigate={navigate} />
      </InfoPageShell>
    );
  }

  if (path === '/privacy-policy') {
    return (
      <InfoPageShell theme={theme} onToggleTheme={toggleTheme} onNavigate={navigate}>
        <LegalPage variant="privacy" onNavigate={navigate} />
      </InfoPageShell>
    );
  }

  if (path === '/terms') {
    return (
      <InfoPageShell theme={theme} onToggleTheme={toggleTheme} onNavigate={navigate}>
        <LegalPage variant="terms" onNavigate={navigate} />
      </InfoPageShell>
    );
  }

  const initialToolSlug = path.startsWith('/tools/')
    ? path.slice('/tools/'.length)
    : null;
  const initialVoiceOpen = path === '/voice-ai';

  return (
    <ChatWorkspace
      backendStatus={backendStatus}
      theme={theme}
      onToggleTheme={toggleTheme}
      onNavigate={navigate}
      initialToolSlug={initialToolSlug}
      initialVoiceOpen={initialVoiceOpen}
    />
  );
}
