import React from 'react';
import type {
  AmbiguityAlert,
  CrossTeamDependency,
  StakeholderTranslationItem,
  StakeholderTranslations,
} from '@/server/schemas/summary.schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/atoms/card';
import { Badge } from '@/components/atoms/badge';
import { AlertTriangle, ArrowRight, GitBranch, Languages } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MeetingIntelligenceSectionsProps {
  ambiguityAlerts?: AmbiguityAlert[] | null;
  crossTeamDependencies?: CrossTeamDependency[] | null;
  stakeholderTranslations?: StakeholderTranslations | null;
  className?: string;
}

const DEFAULT_BADGE_STYLE = 'bg-secondary/60 text-foreground border-border/60';

const SEVERITY_BADGE_STYLES: Record<string, string> = {
  HIGH: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  CRITICAL: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  MEDIUM: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  LOW: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
};

const DEPENDENCY_STATUS_STYLES: Record<string, string> = {
  BLOCKED: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  AT_RISK: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  PENDING: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  IN_PROGRESS: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
  RESOLVED: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  COMPLETED: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  DONE: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
};

const TRANSLATION_AUDIENCE_ORDER: ReadonlyArray<{
  key: keyof StakeholderTranslations;
  label: string;
}> = [
  { key: 'dev_to_pm', label: 'Dev → PM' },
  { key: 'pm_to_executive', label: 'PM → Executive' },
  { key: 'technical_to_business', label: 'Technical → Business' },
  { key: 'custom_translation', label: 'Custom Translation' },
];

function getLookupStyle(value: string, styleMap: Record<string, string>): string {
  const normalized = value.trim().toUpperCase().replace(/\s+/g, '_');
  return styleMap[normalized] ?? DEFAULT_BADGE_STYLE;
}

function AmbiguityDetectorSection({ alerts }: { alerts: AmbiguityAlert[] }) {
  if (alerts.length === 0) return null;

  return (
    <div data-testid="ambiguity-detector-section" className="space-y-3 max-w-full min-w-0">
      <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
        <span>Ambiguity Detector ({alerts.length})</span>
      </h3>
      <div className="space-y-3 max-w-full min-w-0">
        {alerts.map((alert, idx) => (
          <Card key={idx} className="border-border/60 bg-card/40 max-w-full overflow-hidden">
            <CardHeader className="pb-2">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 min-w-0">
                <CardTitle className="text-sm font-semibold text-foreground break-words min-w-0">
                  {alert.quote_or_topic}
                </CardTitle>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <Badge
                    variant="outline"
                    className={cn(
                      'text-[10px] font-bold uppercase whitespace-nowrap',
                      getLookupStyle(alert.severity, SEVERITY_BADGE_STYLES)
                    )}
                  >
                    {alert.severity}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-medium bg-secondary/50 whitespace-nowrap"
                  >
                    {alert.ambiguity_type}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="break-words min-w-0">
                <span className="font-semibold text-foreground/80">Impact / Risk: </span>
                <span className="text-muted-foreground">{alert.impact_risk}</span>
              </div>
              <div className="break-words min-w-0">
                <span className="font-semibold text-foreground/80">Suggested Clarification: </span>
                <span className="text-foreground/90">{alert.suggested_clarification}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function CrossTeamDependencySection({ dependencies }: { dependencies: CrossTeamDependency[] }) {
  if (dependencies.length === 0) return null;

  return (
    <div data-testid="cross-team-dependency-section" className="space-y-3 max-w-full min-w-0">
      <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
        <GitBranch className="h-4 w-4 text-sky-400 shrink-0" />
        <span>Cross-Team Dependencies ({dependencies.length})</span>
      </h3>
      <div className="space-y-3 max-w-full min-w-0">
        {dependencies.map((dep, idx) => (
          <Card key={idx} className="border-border/60 bg-card/40 max-w-full overflow-hidden">
            <CardContent className="p-4 space-y-2.5 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 font-semibold text-foreground min-w-0">
                  <Badge variant="outline" className="text-[11px] bg-primary/10 text-primary border-primary/30">
                    {dep.source_team}
                  </Badge>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <Badge variant="outline" className="text-[11px] bg-secondary/60 text-foreground border-border/60">
                    {dep.target_team}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <Badge
                    variant="outline"
                    className={cn(
                      'text-[10px] font-bold uppercase whitespace-nowrap',
                      getLookupStyle(dep.status, DEPENDENCY_STATUS_STYLES)
                    )}
                  >
                    {dep.status}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-medium bg-secondary/50 whitespace-nowrap"
                  >
                    {dep.dependency_type}
                  </Badge>
                </div>
              </div>
              <p className="text-sm font-medium text-foreground break-words">
                {dep.dependency_item}
              </p>
              {dep.due_date_or_milestone && (
                <div className="text-muted-foreground break-words">
                  <span className="font-semibold text-foreground/80">Due / Milestone: </span>
                  {dep.due_date_or_milestone}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

interface TranslationEntry {
  key: keyof StakeholderTranslations;
  label: string;
  item: StakeholderTranslationItem;
}

function getTranslationEntries(
  translations?: StakeholderTranslations | null
): TranslationEntry[] {
  if (!translations) return [];

  const entries: TranslationEntry[] = [];
  for (const { key, label } of TRANSLATION_AUDIENCE_ORDER) {
    const item = translations[key];
    if (item) {
      entries.push({ key, label, item });
    }
  }
  return entries;
}

function StakeholderTranslationsSection({ entries }: { entries: TranslationEntry[] }) {
  if (entries.length === 0) return null;

  return (
    <div data-testid="stakeholder-translations-section" className="space-y-3 max-w-full min-w-0">
      <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
        <Languages className="h-4 w-4 text-indigo-400 shrink-0" />
        <span>Stakeholder Communication Translator ({entries.length})</span>
      </h3>
      <div className="space-y-3 max-w-full min-w-0">
        {entries.map(({ key, label, item }) => (
          <Card key={key} className="border-border/60 bg-card/40 max-w-full overflow-hidden">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Badge
                  variant="outline"
                  className="text-[11px] font-semibold bg-indigo-500/15 text-indigo-400 border-indigo-500/30"
                >
                  {label}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="break-words min-w-0">
                <span className="font-semibold text-foreground/80 block mb-0.5">Key Message</span>
                <span className="text-foreground/90">{item.key_message}</span>
              </div>
              <div className="break-words min-w-0">
                <span className="font-semibold text-foreground/80 block mb-0.5">Business Impact</span>
                <span className="text-muted-foreground">{item.business_impact}</span>
              </div>
              <div className="break-words min-w-0">
                <span className="font-semibold text-foreground/80 block mb-0.5">Risks &amp; Trade-offs</span>
                <span className="text-muted-foreground">{item.risks_and_tradeoffs}</span>
              </div>
              <div className="break-words min-w-0">
                <span className="font-semibold text-foreground/80 block mb-0.5">Recommended Next Step</span>
                <span className="text-foreground/90">{item.recommended_next_step}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function MeetingIntelligenceSections({
  ambiguityAlerts,
  crossTeamDependencies,
  stakeholderTranslations,
  className,
}: MeetingIntelligenceSectionsProps) {
  const alerts = ambiguityAlerts ?? [];
  const dependencies = crossTeamDependencies ?? [];
  const translationEntries = getTranslationEntries(stakeholderTranslations);

  if (alerts.length === 0 && dependencies.length === 0 && translationEntries.length === 0) {
    return null;
  }

  return (
    <div
      data-testid="meeting-intelligence-sections"
      className={cn('space-y-6 max-w-full min-w-0', className)}
    >
      <AmbiguityDetectorSection alerts={alerts} />
      <CrossTeamDependencySection dependencies={dependencies} />
      <StakeholderTranslationsSection entries={translationEntries} />
    </div>
  );
}
