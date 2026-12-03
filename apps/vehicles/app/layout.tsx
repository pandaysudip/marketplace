import '@app/shared/styles.css';
import Shell from '@app/shared/Shell';
import { config } from '../config';
export const metadata = { title: config.name };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body><Shell config={config}>{children}</Shell></body></html>);
}
