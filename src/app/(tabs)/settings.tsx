import { useRouter } from 'expo-router';

import { ActivityCard } from '@/components/cards/activity-card';
import { Screen } from '@/components/layout/screen';
import { SectionHeader } from '@/components/ui/section-header';
import { useLanguage } from '@/hooks/use-language';
import { useThemePreference } from '@/hooks/use-theme-preference';

const appearanceLabels = { system: 'Follows your phone', light: 'Light', dark: 'Dark' };

export default function SettingsScreen() {
  const router = useRouter();
  const { language } = useLanguage();
  const languageName = { en: 'English', kn: 'ಕನ್ನಡ', hi: 'हिन्दी', ta: 'தமிழ்' }[language];
  const { preference } = useThemePreference();

  const sections = [
    {
      title: 'Family',
      description: 'Connect family members to your account',
      detail: 'Not set up',
      href: '/settings/family',
    },
    {
      title: 'Language',
      description: 'The language OSMIUM shows you',
      detail: languageName,
      href: '/settings/language',
    },
    {
      title: 'Appearance',
      description: 'Light, dark, or follow your phone',
      detail: appearanceLabels[preference],
      href: '/settings/appearance',
    },
    {
      title: 'Notifications',
      description: 'Reminders and alerts',
      detail: 'Not available yet',
      href: '/settings/notifications',
    },
    {
      title: 'Privacy & Safety',
      description: 'Camera, your history, and your data',
      detail: 'Review',
      href: '/settings/privacy',
    },
    {
      title: 'About OSMIUM',
      description: 'Version and app details',
      detail: 'Details',
      href: '/settings/about',
    },
  ] as const;

  return (
    <Screen>
      <SectionHeader accent title="Settings" />

      {sections.map((section) => (
        <ActivityCard
          key={section.href}
          title={section.title}
          description={section.description}
          rightLabel={section.detail}
          onPress={() => router.push(section.href)}
        />
      ))}
    </Screen>
  );
}
