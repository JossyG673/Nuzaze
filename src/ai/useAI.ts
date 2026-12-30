import { useCallback } from 'react';
import { useApp, useSettings } from '../state/appStore';
import {
  DEFAULT_AI_SETTINGS,
  type AIFeature,
  type AISettings,
  type AILanguage,
  type AIMode,
} from './types';

/** Read/write the AI settings block without touching other settings. */
export function useAI() {
  const settings = useSettings();
  const updateSettings = useApp((state) => state.updateSettings);
  const ai = settings.ai ?? DEFAULT_AI_SETTINGS;

  const updateAI = useCallback(
    (patch: Partial<AISettings>) => {
      const current = useApp.getState().settings.ai ?? DEFAULT_AI_SETTINGS;
      return updateSettings({
        ai: {
          ...current,
          ...patch,
          consents: { ...current.consents, ...(patch.consents ?? {}) },
        },
      });
    },
    [updateSettings],
  );

  const setConsent = useCallback(
    (feature: AIFeature, value: boolean) => {
      const current = useApp.getState().settings.ai ?? DEFAULT_AI_SETTINGS;
      return updateSettings({ ai: { ...current, consents: { ...current.consents, [feature]: value } } });
    },
    [updateSettings],
  );

  const setMode = useCallback((mode: AIMode) => updateAI({ mode }), [updateAI]);
  const setLanguage = useCallback((language: AILanguage) => updateAI({ language }), [updateAI]);

  return { ai, updateAI, setConsent, setMode, setLanguage };
}
