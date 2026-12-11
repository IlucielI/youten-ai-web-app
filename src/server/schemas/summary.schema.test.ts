import { describe, it, expect } from 'vitest';
import {
  AmbiguityAlertSchema,
  CrossTeamDependencySchema,
  StakeholderTranslationItemSchema,
  StakeholderTranslationsSchema,
  MomStructuredDataSchema,
  TechReviewStructuredDataSchema,
  GeneralStructuredDataSchema,
  DailyStandupStructuredDataSchema,
  OneOnOneStructuredDataSchema,
  SalesDiscoveryStructuredDataSchema,
  ResearchDeepdiveStructuredDataSchema,
} from './summary.schema';
import {
  MomActionPriority,
  OneOnOneSentiment,
  OneOnOneParty,
  DailyStandupSprintStatus,
} from '../constants/template.constant';

const sampleAmbiguityAlert = {
  quote_or_topic: 'Launch will happen sometime next month',
  ambiguity_type: 'vague_deadline',
  impact_risk: 'Marketing and QA cannot align release readiness.',
  suggested_clarification: 'Confirm exact release date and freeze window.',
  severity: 'HIGH',
};

const sampleCrossTeamDependency = {
  source_team: 'Frontend',
  target_team: 'Core API',
  dependency_item: 'Expose target_audience filter on summary endpoint',
  dependency_type: 'API_CONTRACT',
  status: 'IN_PROGRESS',
  due_date_or_milestone: 'Sprint 24',
};

const sampleTranslationItem = {
  key_message: 'API latency reduced by 40% via Redis caching.',
  business_impact: 'Faster page loads improve user retention.',
  risks_and_tradeoffs: 'Requires cache invalidation on summary regeneration.',
  recommended_next_step: 'Approve production rollout for 10% traffic.',
};

const sampleIntelligenceFields = {
  ambiguity_alerts: [sampleAmbiguityAlert],
  cross_team_dependencies: [sampleCrossTeamDependency],
  stakeholder_translations: {
    dev_to_pm: sampleTranslationItem,
    pm_to_executive: sampleTranslationItem,
    technical_to_business: sampleTranslationItem,
    custom_translation: sampleTranslationItem,
  },
};

describe('Meeting Intelligence Zod Schemas', () => {
  it('validates AmbiguityAlertSchema, CrossTeamDependencySchema, and StakeholderTranslationsSchema', () => {
    expect(AmbiguityAlertSchema.safeParse(sampleAmbiguityAlert).success).toBe(true);
    expect(CrossTeamDependencySchema.safeParse(sampleCrossTeamDependency).success).toBe(true);
    expect(
      CrossTeamDependencySchema.safeParse({
        ...sampleCrossTeamDependency,
        due_date_or_milestone: null,
      }).success
    ).toBe(true);
    expect(StakeholderTranslationItemSchema.safeParse(sampleTranslationItem).success).toBe(true);
    expect(
      StakeholderTranslationsSchema.safeParse(sampleIntelligenceFields.stakeholder_translations)
        .success
    ).toBe(true);
  });

  it('rejects malformed ambiguity alert and dependency payloads', () => {
    expect(AmbiguityAlertSchema.safeParse({ quote_or_topic: 'Only topic' }).success).toBe(false);
    expect(CrossTeamDependencySchema.safeParse({ source_team: 'FE' }).success).toBe(false);
    expect(StakeholderTranslationItemSchema.safeParse({ key_message: 'Missing fields' }).success).toBe(
      false
    );
  });

  it('validates all 7 meeting/work templates with and without meeting intelligence fields', () => {
    const momBase = {
      meeting_title: 'Q4 Planning',
      meeting_goal: 'Align roadmap',
      executive_summary: 'Aligned on Q4 goals.',
      meeting_dynamics: {
        speaker_talk_time: [{ speaker: 'Alice', percentage: 60, duration_minutes: 18 }],
        consensus_score: 'High',
        sentiment_trajectory: 'Positive',
      },
      stakeholder_perspectives: {
        executive_brief: 'On track',
        engineering_focus: 'API stability',
        product_delivery: 'Release v2',
      },
      key_decisions: [],
      action_items: [
        {
          task: 'Ship feature',
          pic: 'Bob',
          due_date: '2026-12-20',
          priority: MomActionPriority.P1,
          definition_of_done: 'Merged and deployed',
          cost_of_inaction: 'Delayed launch',
        },
      ],
      open_issues: [],
      next_meeting: null,
    };

    const techReviewBase = {
      context: 'Auth service migration',
      decisions_adopted: [],
      rejected_alternatives: [],
      nfr_assessment: {
        security: 'JWT rotation',
        performance_scalability: 'Sub-50ms',
        reliability_resilience: 'Multi-AZ',
      },
      technical_debt_impact: null,
      action_items: [],
    };

    const generalBase = {
      executive_overview: 'Weekly sync overview',
      key_takeaways: ['Focus on reliability'],
    };

    const standupBase = {
      sprint_health: {
        status: DailyStandupSprintStatus.ON_TRACK,
        summary: 'No major blockers',
      },
      member_updates: [],
      critical_blockers: [],
      parking_lot_discussions: [],
    };

    const oneOnOneBase = {
      wellbeing_assessment: {
        sentiment_score: OneOnOneSentiment.BALANCED,
        summary: 'Steady pace',
      },
      key_wins: ['Shipped v1'],
      blockers: [],
      feedback_exchanged: { for_report: [], for_manager: [] },
      growth_notes: null,
      commitments: [
        {
          party: OneOnOneParty.MANAGER,
          action_item: 'Review promo packet',
          timeline: 'Next Friday',
        },
      ],
    };

    const salesBase = {
      prospect_company: 'Acme Corp',
      deal_stage_suggested: 'Discovery',
      pain_points: [],
      desired_outcomes: [],
      meddpicc: {
        metrics: '30% time saved',
        economic_buyer: 'VP Ops',
        decision_criteria: 'SOC2',
        champion: 'Lead PM',
        competition: null,
      },
      objections: [],
      next_steps: [],
    };

    const researchBase = {
      research_title: 'Audio Diarization Benchmark',
      abstract_or_summary: 'Evaluated Whisper + PyAnnote',
      key_methodology: 'WER comparison',
      literature_synthesis: [],
      key_findings: [],
      limitations_and_future_work: [],
    };

    const pairs = [
      [MomStructuredDataSchema, momBase],
      [TechReviewStructuredDataSchema, techReviewBase],
      [GeneralStructuredDataSchema, generalBase],
      [DailyStandupStructuredDataSchema, standupBase],
      [OneOnOneStructuredDataSchema, oneOnOneBase],
      [SalesDiscoveryStructuredDataSchema, salesBase],
      [ResearchDeepdiveStructuredDataSchema, researchBase],
    ] as const;

    for (const [schema, baseData] of pairs) {
      expect(schema.safeParse(baseData).success).toBe(true);
      expect(
        schema.safeParse({
          ...baseData,
          ambiguity_alerts: null,
          cross_team_dependencies: null,
          stakeholder_translations: null,
        }).success
      ).toBe(true);

      const withIntelligence = schema.safeParse({
        ...baseData,
        ...sampleIntelligenceFields,
      });
      expect(withIntelligence.success).toBe(true);
      if (withIntelligence.success) {
        expect(withIntelligence.data.ambiguity_alerts).toHaveLength(1);
        expect(withIntelligence.data.cross_team_dependencies).toHaveLength(1);
        expect(withIntelligence.data.stakeholder_translations?.dev_to_pm?.key_message).toBe(
          sampleTranslationItem.key_message
        );
      }
    }
  });
});
