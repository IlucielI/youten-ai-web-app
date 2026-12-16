import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SummaryViewer } from './SummaryViewer';
import { TemplateKey } from '@/server/constants/template.constant';

describe('SummaryViewer Organism', () => {
  it('renders loading skeleton when isLoading is true', () => {
    render(<SummaryViewer isLoading={true} />);
    expect(screen.getByTestId('summary-viewer-loading')).toBeInTheDocument();
  });

  it('renders empty state when no summary is provided', () => {
    render(<SummaryViewer summary={null} />);
    expect(screen.getByTestId('summary-viewer-empty')).toBeInTheDocument();
    expect(screen.getByText('Belum Ada Ringkasan')).toBeInTheDocument();
  });

  it('renders MOM structured template correctly', () => {
    const momData = {
      meeting_title: 'Sprint Planning Q4',
      meeting_goal: 'Finalisasi roadmap sprint',
      executive_summary: 'Rapat menyepakati prioritas fitur utama.',
      meeting_dynamics: {
        speaker_talk_time: [{ speaker: 'Bayu', percentage: 60, duration_minutes: 12 }],
        consensus_score: 'Tinggi (90%)',
        sentiment_trajectory: 'Positif Konstruktif',
      },
      stakeholder_perspectives: {
        executive_brief: 'Fokus ROI',
        engineering_focus: 'Stabilitas sistem',
        product_delivery: 'Penyelesaian MVP',
      },
      key_decisions: [
        {
          decision: 'Migrasi ke arsitektur baru',
          root_cause_trigger: 'Skalabilitas bottleneck',
          contested_points: 'Estimasi waktu',
          quantitative_impact: 'Peningkatan throughput 3x',
          approved_by: 'CTO',
        },
      ],
      action_items: [
        {
          task: 'Buat POC pipeline',
          pic: 'Bayu',
          due_date: '2026-10-10',
          priority: 'P0' as const,
          definition_of_done: 'Semua unit test pass',
          cost_of_inaction: 'Penundaan peluncuran',
        },
      ],
      open_issues: ['Kebutuhan lisensi tambahan'],
      next_meeting: 'Senin depan, 10:00 WIB',
    };

    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.MOM,
          structured_data: momData,
          markdown_content: '# Fallback',
        }}
      />
    );

    expect(screen.getByTestId('mom-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Sprint Planning Q4')).toBeInTheDocument();
    expect(screen.getByText('Buat POC pipeline')).toBeInTheDocument();
  });

  it('renders 1_ON_1 structured template correctly', () => {
    const oneOnOneData = {
      wellbeing_assessment: {
        sentiment_score: 'Energetic' as const,
        summary: 'Anggota tim merasa sangat termotivasi dan antusias.',
      },
      key_wins: ['Menyelesaikan audit sistem tepat waktu'],
      blockers: ['Ketergantungan pada tim infrastruktur'],
      feedback_exchanged: {
        for_report: ['Terus tingkatkan komunikasi lintas tim'],
        for_manager: ['Mohon alokasikan waktu mentoring rutin'],
      },
      growth_notes: 'Tertarik mendalami arsitektur cloud terdistribusi.',
      commitments: [
        {
          party: 'MANAGER' as const,
          action_item: 'Membantu koordinasi dengan tim infra',
          timeline: 'Minggu ini',
        },
      ],
    };

    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.ONE_ON_ONE,
          structured_data: oneOnOneData,
        }}
      />
    );

    expect(screen.getByTestId('one-on-one-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Menyelesaikan audit sistem tepat waktu')).toBeInTheDocument();
    expect(screen.getByText('Membantu koordinasi dengan tim infra')).toBeInTheDocument();
  });

  it('renders INTERVIEW structured template correctly', () => {
    const interviewData = {
      candidate_name: 'Budi Santoso',
      target_role: 'Senior Backend Engineer',
      recommendation: 'STRONG HIRE' as const,
      justification: 'Pemahaman sistem mendalam dan komunikasi yang sangat solid.',
      competency_scores: [
        {
          competency: 'System Design',
          rating: 'Exceeds' as const,
          evidence: 'Mampu merancang distributed cache dengan konsistensi yang baik.',
        },
      ],
      strengths: ['Problem solving analitis', 'Pengalaman Go mendalam'],
      concerns: ['Belum banyak pengalaman dengan Kubernetes production'],
      culture_fit_notes: 'Sangat cocok dengan kultur agile dan kolaboratif tim.',
      next_round_probes: ['Tanyakan lebih dalam tentang skenario zero-downtime deploy'],
    };

    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.INTERVIEW,
          structured_data: interviewData,
        }}
      />
    );

    expect(screen.getByTestId('interview-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Budi Santoso')).toBeInTheDocument();
    expect(screen.getByText(/Strong Hire/i)).toBeInTheDocument();
  });

  it('renders TECH_REVIEW structured template correctly', () => {
    const techData = {
      context: 'Pembaruan mekanisme caching untuk mengatasi peak traffic.',
      decisions_adopted: [
        {
          decision: 'Menggunakan Redis Cluster',
          technical_justification: 'Latensi rendah dan sharding otomatis',
        },
      ],
      rejected_alternatives: [
        {
          alternative: 'Memcached',
          rejection_reason: 'Kurangnya dukungan tipe data kompleks',
        },
      ],
      nfr_assessment: {
        security: 'TLS diaktifkan pada koneksi internal',
        performance_scalability: 'Sub-millisecond query latency',
        reliability_resilience: 'Multi-AZ failover diaktifkan',
      },
      technical_debt_impact: 'Perlu script migrasi schema cache lama.',
      action_items: [
        {
          task: 'Setup Redis cluster staging',
          assignee: 'Bayu',
          target_sprint: 'Sprint 24',
        },
      ],
    };

    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.TECH_REVIEW,
          structured_data: techData,
        }}
      />
    );

    expect(screen.getByTestId('tech-review-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Menggunakan Redis Cluster')).toBeInTheDocument();
    expect(screen.getByText('Memcached')).toBeInTheDocument();
  });

  it('renders SALES_DISCOVERY structured template correctly', () => {
    const salesData = {
      prospect_company: 'PT Maju Digital',
      deal_stage_suggested: 'Discovery / Demo',
      pain_points: [
        {
          pain: 'Transkrip manual memakan waktu 4 jam per rapat',
          cost_of_inaction: 'Biaya operasional membengkak $20k/bulan',
        },
      ],
      desired_outcomes: ['Otomatisasi notula rapat dengan ringkasan AI'],
      meddpicc: {
        metrics: 'Penghematan waktu 80%',
        economic_buyer: 'VP Operations',
        decision_criteria: 'Akurasi transkrip bahasa Indonesia dan keamanan data',
        champion: 'Head of PMO',
        competition: 'Penyedia transkripsi konvensional',
      },
      objections: ['Kekhawatiran privasi data audio meeting internal'],
      next_steps: [
        {
          action: 'Kirimkan security whitepaper dan NDA',
          owner: 'Account Executive',
          target_date: '2026-10-08',
        },
      ],
    };

    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.SALES_DISCOVERY,
          structured_data: salesData,
        }}
      />
    );

    expect(screen.getByTestId('sales-discovery-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('PT Maju Digital')).toBeInTheDocument();
    expect(screen.getByText('Transkrip manual memakan waktu 4 jam per rapat')).toBeInTheDocument();
  });

  it('renders DAILY_STANDUP structured template correctly', () => {
    const standupData = {
      sprint_health: {
        status: 'ON TRACK' as const,
        summary: 'Sprint berjalan lancar, semua task prioritas mendekati selesai.',
      },
      member_updates: [
        {
          member_name: 'Dewi',
          yesterday: ['Menyelesaikan komponen audio player'],
          today: ['Mengerjakan summary viewer polymorphism'],
          blockers: [],
        },
      ],
      critical_blockers: [],
      parking_lot_discussions: [
        {
          topic: 'Standardisasi format timestamp video',
          participants: ['Dewi', 'Bayu'],
        },
      ],
    };

    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.DAILY_STANDUP,
          structured_data: standupData,
        }}
      />
    );

    expect(screen.getByTestId('daily-standup-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Dewi')).toBeInTheDocument();
    expect(screen.getByText('Menyelesaikan komponen audio player')).toBeInTheDocument();
  });

  it('renders GENERAL structured template correctly', () => {
    const generalData = {
      executive_overview: 'Diskusi strategi pengembangan produk tahun 2027.',
      core_themes: [
        {
          theme: 'Adopsi AI Voice Agent',
          summary_points: ['Peluang pasar enterprise', 'Kebutuhan integrasi Zoom/Meet'],
        },
      ],
      key_takeaways: ['Fokus pada latensi rendah di bawah 2 detik'],
      notable_quotes: [
        {
          quote: 'Pengalaman pengguna adalah pembeda utama produk kita.',
          speaker: 'CEO',
          context: 'Saat pembukaan sesi visi produk',
        },
      ],
      referenced_resources: ['https://example.com/voice-benchmark'],
    };

    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.GENERAL,
          structured_data: generalData,
        }}
      />
    );

    expect(screen.getByTestId('general-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Adopsi AI Voice Agent')).toBeInTheDocument();
    expect(screen.getByText(/Pengalaman pengguna adalah pembeda utama/i)).toBeInTheDocument();
  });

  it('falls back to markdown fallback if structured data is incomplete or invalid', () => {
    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.MOM,
          structured_data: { invalid_key: true },
          markdown_content: 'Ini adalah ringkasan fallback markdown naratif.',
        }}
      />
    );

    expect(screen.getByTestId('markdown-summary-fallback')).toBeInTheDocument();
    expect(screen.getByText('Ini adalah ringkasan fallback markdown naratif.')).toBeInTheDocument();
  });

  it('renders custom angle banner when custom_angle is present', () => {
    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.GENERAL,
          custom_angle: 'Sorot aspek keamanan dan audit finansial',
          markdown_content: 'Ringkasan narasi.',
        }}
      />
    );

    expect(screen.getByText(/Sorot aspek keamanan dan audit finansial/i)).toBeInTheDocument();
  });

  it('renders rich markdown and strips AI artifact directives cleanly', () => {
    const rawAiMarkdown = `Ringkasan eksekutif dibuat dari materi tersedia.

:::writing{variant="document" title="Executive Memo — Sintesis Diskusi Eksekutif" id="58391"}
# Executive Memo

## Topik Utama
Peran individu terhadap negara dan organisasi.

| Cue | Catatan |
|---|---|
| Pertanyaan Kunci | Apa ekspektasi warga? |

:::`;

    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.GENERAL,
          markdown_content: rawAiMarkdown,
        }}
      />
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Executive Memo' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Topik Utama' })).toBeInTheDocument();
    expect(screen.getByText('Apa ekspektasi warga?')).toBeInTheDocument();
    // Directive tag should NOT be rendered in document
    expect(screen.queryByText(/:::writing/)).not.toBeInTheDocument();
  });

  it('renders PODCAST structured template correctly', () => {
    const podcastData = {
      episode_title: 'Berbincang dengan Bernadya',
      show_notes: 'Episode spesial mengulas perjalanan musikal dan pembuatan album terbaru.',
      guest_overview: {
        guest_name: 'Bernadya Ribka',
        guest_title: 'Penyanyi & Penulis Lagu',
        bio_or_background: 'Penyanyi muda berbakat asal Surabaya peraih berbagai penghargaan musik.',
      },
      topic_chapters: [
        {
          timestamp: '00:00 - 15:30',
          topic: 'Awal Mula Karier Musik',
          summary: 'Bernadya menceritakan awal mula ketertarikannya menulis lagu sejak masa remaja.',
        },
      ],
      key_takeaways: ['Menulis lagu dari kejujuran perasaan pribadi'],
      golden_quotes: [
        {
          quote: 'Musik adalah cara terbaikku untuk bercerita tanpa rasa takut.',
          speaker: 'Bernadya',
          context: 'Menjelaskan proses kreatif',
        },
      ],
      referenced_resources: [
        {
          title: 'Album Sialnya, Hidup Harus Tetap Berjalan',
          type: 'album',
          description: 'Album debut',
        },
      ],
    };

    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.PODCAST,
          structured_data: podcastData,
        }}
      />
    );

    expect(screen.getByTestId('podcast-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Berbincang dengan Bernadya')).toBeInTheDocument();
    expect(screen.getByText('Bernadya Ribka')).toBeInTheDocument();
    expect(screen.getByText('Awal Mula Karier Musik')).toBeInTheDocument();
    expect(screen.getByText(/Musik adalah cara terbaikku/)).toBeInTheDocument();
  });

  it('auto-parses PODCAST structured JSON from markdown_content when structured_data is empty', () => {
    const rawJsonPodcast = JSON.stringify({
      episode_title: 'Podcast Auto-Parsed dari JSON',
      show_notes: 'Catatan episode yang berhasil di-parse secara otomatis.',
      topic_chapters: [
        {
          timestamp: '05:00',
          topic: 'Pembahasan Utama',
          summary: 'Ringkasan babak topik penting.',
        },
      ],
      key_takeaways: ['Takeaway pertama'],
      golden_quotes: [
        {
          quote: 'Kutipan berharga',
          speaker: 'Pembicara A',
        },
      ],
    });

    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.PODCAST,
          structured_data: {},
          markdown_content: rawJsonPodcast,
        }}
      />
    );

    // Should successfully auto-parse and render structured PodcastRenderer instead of raw JSON string
    expect(screen.getByTestId('podcast-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Podcast Auto-Parsed dari JSON')).toBeInTheDocument();
    expect(screen.getByText('Pembahasan Utama')).toBeInTheDocument();
  });

  it('renders LECTURE structured template correctly', () => {
    const lectureData = {
      lecture_title: 'Pengantar Sistem Terdistribusi',
      course_summary: 'Kuliah dasar mengenai konsensus, replikasi data, dan partisi jaringan.',
      learning_objectives: ['Memahami teorema CAP'],
      core_concepts: [
        {
          concept: 'Teorema CAP',
          explanation: 'Sistem terdistribusi hanya dapat menjamin 2 dari Consistency, Availability, Partition tolerance.',
          examples: 'Database Spanner vs Dynamo',
        },
      ],
      technical_glossary: [
        {
          term: 'Split-Brain',
          definition: 'Kondisi di mana node jaringan terisolasi dan bertindak sebagai leader ganda.',
        },
      ],
      topic_notes: [
        {
          topic: 'Konsensus Raft',
          key_points: ['Leader election', 'Log replication'],
        },
      ],
      exam_review_questions: [
        {
          question: 'Jelaskan perbedaan synchronous dan asynchronous replication?',
          hint_or_key_answer: 'Sync menjamin konsistensi kuat dengan trade-off latensi tinggi.',
        },
      ],
    };

    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.LECTURE,
          structured_data: lectureData,
        }}
      />
    );

    expect(screen.getByTestId('lecture-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Pengantar Sistem Terdistribusi')).toBeInTheDocument();
    expect(screen.getByText('Teorema CAP')).toBeInTheDocument();
    expect(screen.getByText('Split-Brain')).toBeInTheDocument();
  });

  it('renders MUSIC_LYRICS structured template correctly', () => {
    const musicData = {
      song_title: 'Satu Bulan',
      artist_or_performers: 'Bernadya',
      musical_style: 'Indie Pop / Akustik',
      structured_lyrics: [
        {
          section: 'Verse 1',
          lyrics: 'Belum ada satu bulan\nKu yakin kau sudah lupa',
        },
      ],
      emotional_tone: {
        primary_mood: 'Melankolis',
        energy_level: 'Lembut',
        sentiment_analysis: 'Reflektif mengenai perpisahan',
      },
      core_message: 'Menerima kenyataan bahwa seseorang telah melangkah maju lebih cepat.',
      thematic_elements: ['Patah Hati', 'Waktu', 'Penerimaan'],
    };

    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.MUSIC_LYRICS,
          structured_data: musicData,
        }}
      />
    );

    expect(screen.getByTestId('music-lyrics-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Satu Bulan')).toBeInTheDocument();
    expect(screen.getByText('Verse 1')).toBeInTheDocument();
    expect(screen.getByText(/Belum ada satu bulan/)).toBeInTheDocument();
    expect(screen.getByText('#Patah Hati')).toBeInTheDocument();
  });

  it('renders RESEARCH_DEEPDIVE structured template correctly', () => {
    const researchData = {
      research_title: 'Evaluasi Skalabilitas Model AI Agentic',
      abstract_or_summary: 'Studi komparatif arsitektur agen otonom terhadap pemrosesan pipeline data skala besar.',
      key_methodology: 'Eksperimen benchmark terkontrol dengan 100 instance paralel.',
      literature_synthesis: ['Riset terdahulu menunjukkan koordinasi multi-agent mengurangi error sebesar 40%'],
      key_findings: [
        {
          finding: 'Pipeline 3-pass mengurangi halusinasi diarization hingga 85%',
          implication: 'Sistem dapat diandalkan untuk audio multi-speaker lebih dari 10 pembicara.',
        },
      ],
      limitations_and_future_work: ['Pengujian pada audio berderau ekstrem di lingkungan outdoor'],
    };

    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.RESEARCH_DEEPDIVE,
          structured_data: researchData,
        }}
      />
    );

    expect(screen.getByTestId('research-deepdive-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Evaluasi Skalabilitas Model AI Agentic')).toBeInTheDocument();
    expect(screen.getByText(/Pipeline 3-pass mengurangi halusinasi/)).toBeInTheDocument();
    expect(screen.getByText(/Sistem dapat diandalkan/)).toBeInTheDocument();
  });

  it('renders PODCAST correctly even when template_category is lowercase "podcast"', () => {
    const podcastData = {
      episode_title: 'Episode Podcast Case Insensitive',
      show_notes: 'Show notes untuk episode huruf kecil.',
      topic_chapters: [{ timestamp: '01:00', topic: 'Topik A', summary: 'Ringkasan A' }],
      key_takeaways: ['Takeaway A'],
      golden_quotes: [{ quote: 'Kutipan A', speaker: 'Speaker A' }],
    };

    render(
      <SummaryViewer
        summary={{
          template_category: 'podcast',
          structured_data: podcastData,
        }}
      />
    );

    expect(screen.getByTestId('podcast-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Episode Podcast Case Insensitive')).toBeInTheDocument();
  });

  it('adapts older podcast format with executive_overview and core_themes into PodcastRenderer', () => {
    const legacyPodcastData = {
      executive_overview: 'Diskusi podcast keluarga artis membahas karya musik dan album baru.',
      core_themes: [
        {
          theme: 'Evolusi Musik Artis',
          summary_points: ['Artis mulai terbuka terhadap kolaborasi'],
        },
      ],
      key_takeaways: ['Menulis lagu dari pengalaman nyata'],
      notable_quotes: [
        {
          quote: 'Perubahannya adalah caraku memandang sesuatu.',
          speaker: 'Bernadya',
          context: 'Membahas proses album',
        },
      ],
      referenced_resources: ['Spotify', 'Album Terlintas'],
    };

    render(
      <SummaryViewer
        summary={{
          template_category: 'podcast',
          structured_data: legacyPodcastData,
        }}
      />
    );

    expect(screen.getByTestId('podcast-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Diskusi podcast keluarga artis membahas karya musik dan album baru.')).toBeInTheDocument();
    expect(screen.getByText('Evolusi Musik Artis')).toBeInTheDocument();
    expect(screen.getByText(/Perubahannya adalah caraku memandang/)).toBeInTheDocument();
  });

  it('renders GeneralRenderer as universal fallback when category is custom but structured_data matches General', () => {
    const customSummary = {
      executive_overview: 'Ringkasan umum untuk kategori yang tidak dikenal.',
      core_themes: [{ theme: 'Tema Utama', summary_points: ['Poin ringkasan'] }],
      key_takeaways: ['Takeaway pertama'],
      notable_quotes: [{ quote: 'Kutipan', speaker: 'Pembicara', context: 'Konteks' }],
    };

    render(
      <SummaryViewer
        summary={{
          template_category: 'CUSTOM_UNKNOWN_CATEGORY',
          structured_data: customSummary,
        }}
      />
    );

    expect(screen.getByTestId('general-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Ringkasan umum untuk kategori yang tidak dikenal.')).toBeInTheDocument();
  });

  it('converts raw JSON string in markdown_content into clean readable Markdown rather than raw JSON braces', () => {
    const rawJsonString = JSON.stringify({
      custom_topic: 'Topik Kustom Terformat',
      summary: 'Penjelasan topik tanpa membocorkan kurung kurawal.',
      key_takeaways: ['Takeaway bersih 1', 'Takeaway bersih 2'],
    });

    render(
      <SummaryViewer
        summary={{
          template_category: 'UNKNOWN_WITHOUT_SCHEMA',
          structured_data: null,
          markdown_content: rawJsonString,
        }}
      />
    );

    expect(screen.getByTestId('markdown-summary-fallback')).toBeInTheDocument();
    expect(screen.getByText('Ringkasan Eksekutif')).toBeInTheDocument();
    expect(screen.getByText('Penjelasan topik tanpa membocorkan kurung kurawal.')).toBeInTheDocument();
    expect(screen.getByText('Takeaway bersih 1')).toBeInTheDocument();
    // Ensure raw JSON brackets do not leak
    expect(screen.queryByText(/\{"custom_topic"/)).not.toBeInTheDocument();
  });

  it('repairs malformed MOM JSON syntax typo in markdown_content and renders MomRenderer', () => {
    const malformedMomJson = `{
      "meeting_title": "Alignin TICS NBS x INSIGNIA",
      "meeting_goal": "Menyepakati arsitektur AWS",
      "executive_summary": "Finalisasi arsitektur Silver-Gold Layer.",
      "meeting_dynamics": {
        "speaker_talk_time": [{"speaker": "Ki", "percentage": 43.1, "duration_minutes": 25}],
        "consensus_score": "85%",
        "sentiment_trajectory": "Kolaboratif"
      ],
      "stakeholder_perspectives": {
        "executive_brief": "Governance AWS terjaga.",
        "engineering_focus": "ClickHouse + S3 Parquet.",
        "product_delivery": "100% migrasi tracker."
      },
      "key_decisions": [
        {
          "decision": "Gunakan 3 EC2 instance",
          "root_cause_trigger": "Keamanan cloud",
          "contested_points": "On-prem vs EC2",
          "quantitative_impact": "3 instance",
          "approved_by": "Pak Oka"
        }
      ],
      "action_items": [
        {
          "task": "Tarik sampel data S3",
          "pic": "Alfan",
          "due_date": "Segera",
          "priority": "P0",
          "definition_of_done": "Sampel diterima",
          "cost_of_inaction": "Blocked"
        }
      ],
      "open_issues": ["Kredensial AWS belum dibuka"],
      "next_meeting": "Evaluasi staging"
    }`;

    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.MOM,
          structured_data: {},
          markdown_content: malformedMomJson,
        }}
      />
    );

    expect(screen.getByTestId('mom-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Alignin TICS NBS x INSIGNIA')).toBeInTheDocument();
    expect(screen.getByText('Tarik sampel data S3')).toBeInTheDocument();
    expect(screen.queryByText(/"meeting_title"/)).not.toBeInTheDocument();
  });

  it('renders enriched GENERAL structured template with discussion_topics and open_points even when core_themes and notable_quotes are omitted', () => {
    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.GENERAL,
          structured_data: {
            executive_overview: 'Ringkasan rapat arsitektur Q1.',
            discussion_topics: [
              {
                topic: 'Migrasi Database',
                key_points: ['Gunakan read replica', 'Monitor connection pool'],
              },
            ],
            open_points: ['Jadwal cutover belum final'],
            action_items: [
              {
                task: 'Siapkan runbook migrasi',
                pic: 'Bayu',
                due_date: 'Jumat',
                priority: 'P1',
              },
            ],
            key_takeaways: ['Downtime di bawah 5 menit'],
          },
        }}
      />
    );

    expect(screen.getByTestId('general-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Migrasi Database')).toBeInTheDocument();
    expect(screen.getByText('Jadwal cutover belum final')).toBeInTheDocument();
    expect(screen.getByText('Siapkan runbook migrasi')).toBeInTheDocument();
  });

  it('renders enriched MOM and TECH_REVIEW templates cleanly even with null optional fields', () => {
    const { rerender } = render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.MOM,
          structured_data: {
            meeting_title: 'Weekly Sync Null-Safe',
            meeting_goal: null,
            executive_summary: 'Sinkronisasi progres mingguan.',
            discussion_topics: [{ topic: 'Topik A', key_points: ['Poin 1'] }],
            meeting_dynamics: {
              speaker_talk_time: [],
              consensus_score: '90%',
              sentiment_trajectory: 'Positif',
            },
            stakeholder_perspectives: {
              executive_brief: 'On track',
              engineering_focus: 'Stabil',
              product_delivery: 'Sesuai jadwal',
            },
            key_decisions: [],
            action_items: [],
            open_issues: null,
            open_points: ['Pertanyaan terbuka dari tim QA'],
            next_meeting: null,
          },
        }}
      />
    );

    expect(screen.getByTestId('mom-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Topik A')).toBeInTheDocument();
    expect(screen.getByText('Pertanyaan terbuka dari tim QA')).toBeInTheDocument();

    rerender(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.TECH_REVIEW,
          structured_data: {
            context: 'Review arsitektur caching',
            discussion_topics: [{ topic: 'Redis Eviction', key_points: ['Gunakan allkeys-lru'] }],
            decisions_adopted: [{ decision: 'Pakai Redis 7', technical_justification: 'Stabil' }],
            rejected_alternatives: [{ alternative: 'In-memory map', rejection_reason: 'Tidak terdistribusi' }],
            nfr_assessment: {
              security: 'TLS aktif',
              performance_scalability: '< 2ms p99',
              reliability_resilience: 'Sentinel HA',
            },
            technical_debt_impact: null,
            open_points: ['Uji beban peak traffic'],
            action_items: [{ task: 'Setup alert memory', assignee: 'Andi', target_sprint: 'Sprint 14' }],
          },
        }}
      />
    );

    expect(screen.getByTestId('tech-review-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Redis Eviction')).toBeInTheDocument();
    expect(screen.getByText('Uji beban peak traffic')).toBeInTheDocument();
  });

  it('renders MOM_SIMPLE structured template with populated topics, notes, and next actions', () => {
    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.MOM_SIMPLE,
          structured_data: {
            meeting_title: 'Sinkronisasi Proyek Q4',
            meeting_date: '16 Desember 2026',
            agenda: 'Review milestone dan pembagian tugas rilis',
            topics: [
              {
                topic_title: 'Infrastruktur & Deployment',
                notes: [
                  'Cluster staging sudah stabil dengan autoscaling aktif.',
                  'Perlu penambahan alert latency API.',
                ],
                next_actions: [
                  {
                    pic: 'Bayu',
                    action: 'Konfigurasi alert Prometheus untuk p99 latency',
                    target: '18 Des 2026',
                  },
                ],
              },
              {
                topic_title: 'Integrasi Pembayaran',
                notes: ['Webhook retry sudah teruji di sandbox.'],
                next_actions: [
                  {
                    pic: 'Sinta',
                    action: 'Verifikasi signature produksi',
                    target: '',
                  },
                ],
              },
            ],
          },
        }}
      />
    );

    expect(screen.getByTestId('mom-simple-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Sinkronisasi Proyek Q4')).toBeInTheDocument();
    expect(screen.getByText('Tanggal:')).toBeInTheDocument();
    expect(screen.getByText('16 Desember 2026')).toBeInTheDocument();
    expect(screen.getByText('Agenda:')).toBeInTheDocument();
    expect(screen.getByText('Review milestone dan pembagian tugas rilis')).toBeInTheDocument();
    expect(screen.getByText('1. Infrastruktur & Deployment')).toBeInTheDocument();
    expect(screen.getByText('2. Integrasi Pembayaran')).toBeInTheDocument();
    expect(
      screen.getByText('Cluster staging sudah stabil dengan autoscaling aktif.')
    ).toBeInTheDocument();
    expect(screen.getByText('Bayu')).toBeInTheDocument();
    expect(screen.getByText('Konfigurasi alert Prometheus untuk p99 latency')).toBeInTheDocument();
    expect(screen.getByText('Target: 18 Des 2026')).toBeInTheDocument();
    expect(screen.getByText('Sinta')).toBeInTheDocument();
    expect(screen.getByText('Verifikasi signature produksi')).toBeInTheDocument();
    expect(screen.queryByText('Target:')).not.toBeInTheDocument();
  });

  it('renders MOM_SIMPLE gracefully when optional fields are empty or missing', () => {
    render(
      <SummaryViewer
        summary={{
          template_category: TemplateKey.MOM_SIMPLE,
          structured_data: {
            meeting_title: '',
            meeting_date: null,
            agenda: undefined,
            topics: [
              {
                topic_title: 'Topik Tanpa Aksi',
                notes: [],
                next_actions: [],
              },
            ],
          },
        }}
      />
    );

    expect(screen.getByTestId('mom-simple-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('1. Topik Tanpa Aksi')).toBeInTheDocument();
    expect(screen.queryByText('Tanggal:')).not.toBeInTheDocument();
    expect(screen.queryByText('Agenda:')).not.toBeInTheDocument();
    expect(screen.queryByText('Catatan')).not.toBeInTheDocument();
    expect(screen.queryByText('Next Actions')).not.toBeInTheDocument();
  });

  it('detects and renders MOM_SIMPLE via fallback when topics with topic_title are present', () => {
    render(
      <SummaryViewer
        summary={{
          template_category: 'UNKNOWN_CATEGORY',
          structured_data: {
            meeting_title: 'Fallback Simple MoM',
            topics: [
              {
                topic_title: 'Diskusi Arsitektur',
                notes: ['Gunakan event-driven queue'],
                next_actions: [{ pic: null, action: 'Buat diagram alur', target: null }],
              },
            ],
          },
        }}
      />
    );

    expect(screen.getByTestId('mom-simple-summary-renderer')).toBeInTheDocument();
    expect(screen.getByText('Fallback Simple MoM')).toBeInTheDocument();
    expect(screen.getByText('1. Diskusi Arsitektur')).toBeInTheDocument();
    expect(screen.getByText('Buat diagram alur')).toBeInTheDocument();
  });
});
