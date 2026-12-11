import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LanguageAudienceControls } from './LanguageAudienceControls';
import { LanguageOption, TargetAudiencePreset } from '@/server/constants/recording.constant';

describe('LanguageAudienceControls Molecule', () => {
  it('renders source language, output language, and target audience selectors', () => {
    render(
      <LanguageAudienceControls
        sourceLanguage={LanguageOption.AUTO}
        onSourceLanguageChange={vi.fn()}
        outputLanguage={LanguageOption.AUTO}
        onOutputLanguageChange={vi.fn()}
        targetAudience=""
        onTargetAudienceChange={vi.fn()}
        idPrefix="test"
      />
    );

    expect(screen.getByTestId('test-source-language-select')).toBeInTheDocument();
    expect(screen.getByTestId('test-output-language-select')).toBeInTheDocument();
    expect(screen.getByTestId('test-target-audience-select')).toBeInTheDocument();
  });

  it('hides source language when showSourceLanguage is false', () => {
    render(
      <LanguageAudienceControls
        showSourceLanguage={false}
        outputLanguage={LanguageOption.AUTO}
        onOutputLanguageChange={vi.fn()}
        targetAudience=""
        onTargetAudienceChange={vi.fn()}
        idPrefix="regen"
      />
    );

    expect(screen.queryByTestId('regen-source-language-select')).not.toBeInTheDocument();
    expect(screen.getByTestId('regen-output-language-select')).toBeInTheDocument();
    expect(screen.getByTestId('regen-target-audience-select')).toBeInTheDocument();
  });

  it('calls change handlers when preset options are selected', () => {
    const onSourceChange = vi.fn();
    const onOutputChange = vi.fn();
    const onAudienceChange = vi.fn();

    render(
      <LanguageAudienceControls
        sourceLanguage={LanguageOption.AUTO}
        onSourceLanguageChange={onSourceChange}
        outputLanguage={LanguageOption.AUTO}
        onOutputLanguageChange={onOutputChange}
        targetAudience=""
        onTargetAudienceChange={onAudienceChange}
        idPrefix="upload"
      />
    );

    fireEvent.change(screen.getByTestId('upload-source-language-select'), {
      target: { value: LanguageOption.ID },
    });
    expect(onSourceChange).toHaveBeenCalledWith(LanguageOption.ID);

    fireEvent.change(screen.getByTestId('upload-output-language-select'), {
      target: { value: LanguageOption.EN },
    });
    expect(onOutputChange).toHaveBeenCalledWith(LanguageOption.EN);

    fireEvent.change(screen.getByTestId('upload-target-audience-select'), {
      target: { value: TargetAudiencePreset.DEV_TO_PM },
    });
    expect(onAudienceChange).toHaveBeenCalledWith(TargetAudiencePreset.DEV_TO_PM);
  });

  it('shows custom input when Custom audience option is selected and forwards typed text', () => {
    const onAudienceChange = vi.fn();

    render(
      <LanguageAudienceControls
        showSourceLanguage={false}
        outputLanguage={LanguageOption.AUTO}
        onOutputLanguageChange={vi.fn()}
        targetAudience=""
        onTargetAudienceChange={onAudienceChange}
        idPrefix="regen"
      />
    );

    fireEvent.change(screen.getByTestId('regen-target-audience-select'), {
      target: { value: TargetAudiencePreset.CUSTOM },
    });

    const customInput = screen.getByTestId('regen-target-audience-custom-input');
    expect(customInput).toBeInTheDocument();

    fireEvent.change(customInput, { target: { value: 'Security & Legal' } });
    expect(onAudienceChange).toHaveBeenCalledWith('Security & Legal');
  });
});
