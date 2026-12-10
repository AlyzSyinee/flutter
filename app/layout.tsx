import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'ALYZ BUILD', description: 'Flutter APK build dashboard' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="id"><body>{children}</body></html>; }
