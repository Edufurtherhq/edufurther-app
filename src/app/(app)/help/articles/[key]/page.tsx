import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { helpEnabled } from '@/lib/config/help';
import { safeDecode } from '@/lib/utils/text';
import { HelpArticleScreen } from '../../_components/HelpArticleScreen';

export const metadata: Metadata = { title: 'Help centre' };

/** `/help/articles/{key}`: one Help article (Help.dc.html `view=article`). */
export default async function HelpArticlePage({ params }: { params: Promise<{ key: string }> }) {
  if (!helpEnabled()) notFound();
  const { key: raw } = await params;
  // A malformed %-sequence must not crash the render: the route answers 404 and the page says so.
  return <HelpArticleScreen articleKey={safeDecode(raw) ?? raw} />;
}
