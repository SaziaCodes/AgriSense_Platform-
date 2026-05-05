import { useEffect, useState, useCallback } from 'react';

export default function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    const onAvailable = () => setDeferredPrompt(window.deferredInstallPrompt || null);
    window.addEventListener('pwa-install-available', onAvailable);
    onAvailable();
    return () => window.removeEventListener('pwa-install-available', onAvailable);
  }, []);

  const promptInstall = useCallback(async () => {
    const prompt = window.deferredInstallPrompt;
    if (!prompt) return false;
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    setDeferredPrompt(null);
    window.deferredInstallPrompt = null;
    return outcome === 'accepted';
  }, []);

  return { deferredPrompt, promptInstall };
}
