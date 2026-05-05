import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

const root = createRoot(document.getElementById('root'));
root.render(<App />);

// Register service worker for PWA
if ('serviceWorker' in navigator) {
	window.addEventListener('load', () => {
		navigator.serviceWorker.register('/sw.js')
			.then((reg) => console.log('Service worker registered.', reg))
			.catch((err) => console.log('Service worker registration failed:', err));
	});
}

// Capture beforeinstallprompt event to allow a custom install button
window.addEventListener('beforeinstallprompt', (e) => {
	e.preventDefault();
	window.deferredInstallPrompt = e;
	window.dispatchEvent(new CustomEvent('pwa-install-available'));
});
