import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Chat – LexLK',
  description: 'Chat with your Sri Lankan legal AI assistant',
};

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
