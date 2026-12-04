'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { fieldControlVariants } from '@/components/admin/campaign/fieldStyles';
import SettingsCard from '@/components/admin/settings/SettingsCard';
import SettingsField, { fieldA11y } from '@/components/admin/settings/SettingsField';
import SettingsSaveBar from '@/components/admin/settings/SettingsSaveBar';
import Notice from '@/components/ui/Notice';
import { getChatbotSettings, settingsFieldErrors, updateChatbotSettings } from '@/lib/api';
import type { ChatbotSupportSettings } from '@/lib/api/types';
import { logger } from '@/lib/logger';

type Draft = { email: string; phone: string; hours: string };
type Feedback = { tone: 'success' | 'danger'; message: string } | null;

const draftOf = (settings: ChatbotSupportSettings): Draft => ({
  email: settings.email,
  phone: settings.phone ?? '',
  hours: settings.hours ?? '',
});

/** Coordonnées que Féo affiche quand il ne sait pas répondre. */
export default function ChatbotContactPanel() {
  const [settings, setSettings] = useState<ChatbotSupportSettings | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    let active = true;
    getChatbotSettings()
      .then((data) => {
        if (!active) return;
        setSettings(data);
        setDraft(draftOf(data));
      })
      .catch((error: unknown) => {
        logger.error('Chargement des réglages de l’assistant impossible', error);
        if (active) setFeedback({ tone: 'danger', message: 'Impossible de charger les réglages de l’assistant.' });
      });
    return () => {
      active = false;
    };
  }, []);

  if (!settings || !draft) {
    return feedback ? <Notice tone="danger">{feedback.message}</Notice> : <p className="text-body-sm text-muted" role="status">Chargement des réglages…</p>;
  }

  const dirty = JSON.stringify(draft) !== JSON.stringify(draftOf(settings));
  const control = (field: keyof Draft) => ({
    value: draft[field],
    onChange: (event: { target: { value: string } }) => {
      setDraft({ ...draft, [field]: event.target.value });
      setErrors((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== field)));
      setFeedback(null);
    },
    className: fieldControlVariants({ invalid: Boolean(errors[field]) }),
  });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    try {
      const saved = await updateChatbotSettings({
        email: draft.email.trim(),
        phone: draft.phone.trim() === '' ? null : draft.phone.trim(),
        hours: draft.hours.trim() === '' ? null : draft.hours.trim(),
      });
      setSettings(saved);
      setDraft(draftOf(saved));
      setErrors({});
      setFeedback({ tone: 'success', message: 'Coordonnées enregistrées : Féo les propose dès maintenant.' });
    } catch (error) {
      const serverErrors = settingsFieldErrors(error);
      setErrors(serverErrors);
      if (Object.keys(serverErrors).length === 0) {
        logger.error('Enregistrement des réglages de l’assistant impossible', error);
        setFeedback({ tone: 'danger', message: 'L’enregistrement a échoué. Réessayez dans un instant.' });
      }
    } finally {
      setSaving(false);
    }
  }

  const reset = () => {
    setDraft(draftOf(settings));
    setErrors({});
    setFeedback(null);
  };

  return (
    <div className="space-y-4">
      {feedback && <Notice tone={feedback.tone}>{feedback.message}</Notice>}

      <SettingsCard
        title="Contact du service vie associative"
        description="Quand Féo ne sait pas répondre, il propose ces coordonnées. Le téléphone et les horaires n’apparaissent que s’ils sont renseignés."
        onSubmit={(event) => void handleSubmit(event)}
        footer={<SettingsSaveBar updatedAt={settings.updatedAt} updatedBy={settings.updatedBy} dirty={dirty} saving={saving} onReset={reset} />}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <SettingsField id="support-email" label="Adresse e-mail" error={errors.email}>
            <input {...fieldA11y('support-email', errors.email)} type="email" required maxLength={180} {...control('email')} />
          </SettingsField>
          <SettingsField id="support-phone" label="Téléphone" hint="Facultatif." error={errors.phone}>
            <input
              {...fieldA11y('support-phone', errors.phone, true)}
              type="tel"
              maxLength={30}
              placeholder="Ex. : 05 55 00 00 00"
              {...control('phone')}
            />
          </SettingsField>
          <div className="sm:col-span-2">
            <SettingsField id="support-hours" label="Horaires d’accueil" hint="Facultatif, sur une ligne." error={errors.hours}>
              <input
                {...fieldA11y('support-hours', errors.hours, true)}
                type="text"
                maxLength={settings.limits.hours}
                placeholder="Ex. : du lundi au vendredi, 8 h 30 – 12 h et 13 h 30 – 17 h"
                {...control('hours')}
              />
            </SettingsField>
          </div>
        </div>
      </SettingsCard>
    </div>
  );
}
