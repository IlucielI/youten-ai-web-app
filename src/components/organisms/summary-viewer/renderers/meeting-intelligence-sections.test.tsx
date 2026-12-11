import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MeetingIntelligenceSections } from './meeting-intelligence-sections';
import { ResearchDeepdiveRenderer } from './research-deepdive-renderer';
import type {
  AmbiguityAlert,
  CrossTeamDependency,
  StakeholderTranslations,
  ResearchDeepdiveStructuredData,
} from '@/server/schemas/summary.schema';

const sampleAlerts: AmbiguityAlert[] = [
  {
    quote_or_topic: 'We should deploy sometime next week',
    ambiguity_type: 'vague_deadline',
    impact_risk: 'Release train may slip without a fixed cutoff.',
    suggested_clarification: 'Set exact deployment date and owner.',
    severity: 'HIGH',
  },
];

const sampleDependencies: CrossTeamDependency[] = [
  {
    source_team: 'Web App',
    target_team: 'Core API',
    dependency_item: 'Add target_audience parameter',
    dependency_type: 'API_CONTRACT',
    status: 'IN_PROGRESS',
    due_date_or_milestone: 'Sprint 14',
  },
];

const sampleTranslations: StakeholderTranslations = {
  dev_to_pm: {
    key_message: 'Schema migration is backward compatible.',
    business_impact: 'Zero downtime during rollout.',
    risks_and_tradeoffs: 'Old summaries omit new cards until regenerated.',
    recommended_next_step: 'Enable feature flag in staging.',
  },
  pm_to_executive: {
    key_message: 'Meeting intelligence upgrade ready for beta.',
    business_impact: 'Reduces manual follow-up across teams.',
    risks_and_tradeoffs: 'Minor increase in LLM token usage.',
    recommended_next_step: 'Approve Q4 enterprise pilot.',
  },
};

describe('MeetingIntelligenceSections', () => {
  it('renders nothing when all intelligence fields are empty or omitted', () => {
    const { container } = render(
      <MeetingIntelligenceSections
        ambiguityAlerts={[]}
        crossTeamDependencies={null}
        stakeholderTranslations={undefined}
      />
    );

    expect(container.firstChild).toBeNull();
    expect(screen.queryByTestId('meeting-intelligence-sections')).not.toBeInTheDocument();
  });

  it('renders nothing when stakeholderTranslations has only null entries', () => {
    const { container } = render(
      <MeetingIntelligenceSections
        stakeholderTranslations={{
          dev_to_pm: null,
          pm_to_executive: null,
          technical_to_business: null,
          custom_translation: null,
        }}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders only non-empty sections', () => {
    render(<MeetingIntelligenceSections ambiguityAlerts={sampleAlerts} />);

    expect(screen.getByTestId('meeting-intelligence-sections')).toBeInTheDocument();
    expect(screen.getByTestId('ambiguity-detector-section')).toBeInTheDocument();
    expect(screen.getByText('We should deploy sometime next week')).toBeInTheDocument();
    expect(screen.getByText('HIGH')).toBeInTheDocument();
    expect(screen.queryByTestId('cross-team-dependency-section')).not.toBeInTheDocument();
    expect(screen.queryByTestId('stakeholder-translations-section')).not.toBeInTheDocument();
  });

  it('renders all three sections when populated', () => {
    render(
      <MeetingIntelligenceSections
        ambiguityAlerts={sampleAlerts}
        crossTeamDependencies={sampleDependencies}
        stakeholderTranslations={sampleTranslations}
      />
    );

    expect(screen.getByTestId('ambiguity-detector-section')).toBeInTheDocument();
    expect(screen.getByTestId('cross-team-dependency-section')).toBeInTheDocument();
    expect(screen.getByTestId('stakeholder-translations-section')).toBeInTheDocument();

    expect(screen.getByText('Web App')).toBeInTheDocument();
    expect(screen.getByText('Core API')).toBeInTheDocument();
    expect(screen.getByText('Add target_audience parameter')).toBeInTheDocument();
    expect(screen.getByText('Sprint 14')).toBeInTheDocument();

    expect(screen.getByText('Dev → PM')).toBeInTheDocument();
    expect(screen.getByText('PM → Executive')).toBeInTheDocument();
    expect(screen.getByText('Schema migration is backward compatible.')).toBeInTheDocument();
  });

  it('integrates cleanly with meeting/work template renderers', () => {
    const researchData: ResearchDeepdiveStructuredData = {
      research_title: 'LLM Evaluation',
      abstract_or_summary: 'Summary of findings',
      key_methodology: null,
      literature_synthesis: [],
      key_findings: [],
      limitations_and_future_work: [],
      ambiguity_alerts: sampleAlerts,
    };

    render(<ResearchDeepdiveRenderer data={researchData} />);

    expect(screen.getByTestId('research-deepdive-summary-renderer')).toBeInTheDocument();
    expect(screen.getByTestId('meeting-intelligence-sections')).toBeInTheDocument();
    expect(screen.getByTestId('ambiguity-detector-section')).toBeInTheDocument();
  });
});
