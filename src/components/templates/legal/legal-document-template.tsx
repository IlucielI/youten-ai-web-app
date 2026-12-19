'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowLeft, Calendar, FileText, ShieldCheck } from 'lucide-react';
import { Navbar } from '@/components/organisms/navbar';
import { Footer } from '@/components/organisms/footer';
import { Badge } from '@/components/atoms/badge';
import { Card, CardContent } from '@/components/atoms/card';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/locales';
import type { LegalDocumentDTO } from '@/server/dtos/legal.dto';

export interface LegalDocumentTemplateProps {
  document: LegalDocumentDTO;
  className?: string;
}

function formatUpdatedDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export const LegalDocumentTemplate: React.FC<LegalDocumentTemplateProps> = ({
  document,
  className,
}) => {
  const { t } = useTranslation();
  const formattedUpdatedAt = useMemo(
    () => formatUpdatedDate(document.updated_at),
    [document.updated_at]
  );

  return (
    <div
      data-testid="legal-document-page"
      className={cn(
        'min-h-screen flex flex-col bg-background text-foreground selection:bg-primary/20 selection:text-primary',
        className
      )}
    >
      <Navbar
        brandName="Youten AI"
        ctaText={t('navbar.ctaText')}
        ctaHref="/login"
        links={[]}
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-6">
        <div className="space-y-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="inline-flex items-center gap-1.5 text-xs">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                <span data-testid="legal-version-badge">v{document.version}</span>
              </Badge>
              <Badge variant="outline" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" />
                <span data-testid="legal-updated-badge">Updated {formattedUpdatedAt}</span>
              </Badge>
            </div>

            <h1
              data-testid="legal-document-title"
              className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground"
            >
              {document.title}
            </h1>
          </div>
        </div>

        <Card className="border-border/60 bg-card/60 shadow-sm overflow-hidden">
          <CardContent className="p-6 sm:p-10">
            <article
              data-testid="legal-document-content"
              className="prose prose-slate dark:prose-invert max-w-none text-foreground/90 leading-relaxed font-sans break-words [overflow-wrap:anywhere]"
            >
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({ children }) => (
                    <h1 className="text-xl md:text-2xl font-bold tracking-tight text-foreground border-b border-border/60 pb-3 mt-6 mb-4 first:mt-0 break-words">
                      {children}
                    </h1>
                  ),
                  h2: ({ children }) => (
                    <h2 className="text-lg md:text-xl font-bold tracking-tight text-foreground mt-7 mb-3 border-b border-border/40 pb-2 break-words">
                      {children}
                    </h2>
                  ),
                  h3: ({ children }) => (
                    <h3 className="text-base font-semibold text-foreground/95 mt-5 mb-2 break-words">
                      {children}
                    </h3>
                  ),
                  p: ({ children }) => (
                    <p className="text-sm md:text-base leading-relaxed text-foreground/85 mb-4 break-words">
                      {children}
                    </p>
                  ),
                  ul: ({ children }) => (
                    <ul className="list-disc list-outside pl-5 space-y-1.5 mb-4 text-sm md:text-base text-foreground/85 marker:text-primary">
                      {children}
                    </ul>
                  ),
                  ol: ({ children }) => (
                    <ol className="list-decimal list-outside pl-5 space-y-1.5 mb-4 text-sm md:text-base text-foreground/85 marker:text-primary">
                      {children}
                    </ol>
                  ),
                  li: ({ children }) => (
                    <li className="leading-relaxed break-words">{children}</li>
                  ),
                  blockquote: ({ children }) => (
                    <blockquote className="border-l-4 border-primary bg-primary/5 pl-4 py-3 my-4 rounded-r-xl italic text-sm md:text-base text-foreground/90 break-words">
                      {children}
                    </blockquote>
                  ),
                  a: ({ href, children }) => (
                    <a
                      href={href}
                      target={href?.startsWith('http') ? '_blank' : undefined}
                      rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
                      className="text-primary underline underline-offset-4 hover:opacity-80"
                    >
                      {children}
                    </a>
                  ),
                  code: ({ children, className: codeClassName }) => {
                    const isBlock = codeClassName?.includes('language-');
                    if (isBlock) {
                      return (
                        <code className={cn('block font-mono text-xs bg-slate-900 text-slate-100 p-4 rounded-xl overflow-x-auto my-3 border border-border/50', codeClassName)}>
                          {children}
                        </code>
                      );
                    }
                    return (
                      <code className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded text-primary font-medium border border-border/40">
                        {children}
                      </code>
                    );
                  },
                  strong: ({ children }) => (
                    <strong className="font-semibold text-foreground">{children}</strong>
                  ),
                }}
              >
                {document.content_markdown}
              </ReactMarkdown>
            </article>
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-muted-foreground">
          <div className="inline-flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5" />
            <span>Youten AI Legal Documentation</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-foreground transition-colors underline underline-offset-4">
              {t('footer.links.privacy')}
            </Link>
            <Link href="/terms" className="hover:text-foreground transition-colors underline underline-offset-4">
              {t('footer.links.terms')}
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};
