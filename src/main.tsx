import { createRoot } from 'react-dom/client';
import { StatusBar, Style } from '@capacitor/status-bar';
import App from './App';
import './styles.css';

(async () => {
  try {
    await StatusBar.setBackgroundColor({ color: '#000000' });
    await StatusBar.setStyle({ style: Style.Dark });
  } catch {}
})();

createRoot(document.getElementById('root')!).render(<App />);
