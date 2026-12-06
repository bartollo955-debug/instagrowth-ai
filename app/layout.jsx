import './globals.css';
import { SpeedInsights } from '@vercel/speed-insights/next';
export const metadata = { title: 'InstaGrowth AI', description: 'Prywatny panel analizy obserwujących Instagrama' };
export default function RootLayout({ children }) {
  return <html lang="pl"><body>{children}<SpeedInsights /></body></html>;
}
