import { SessionUser, SocialProvider } from '../types';
import { AuthError, loginOrRegisterProviderUser } from './auth';

export interface SocialProviderConfig {
  id: SocialProvider;
  label: string;
  firstName: string;
  lastName: string;
  email: string;
}

export const SOCIAL_PROVIDERS: SocialProviderConfig[] = [
  {
    id: 'vk',
    label: 'VK',
    firstName: 'Алексей',
    lastName: 'Соколов',
    email: 'alexey.sokolov@vk.example',
  },
  {
    id: 'max',
    label: 'Max',
    firstName: 'Мария',
    lastName: 'Орлова',
    email: 'maria.orlova@max.example',
  },
  {
    id: 'yandex',
    label: 'Яндекс',
    firstName: 'Дмитрий',
    lastName: 'Волков',
    email: 'dmitry.volkov@yandex.example',
  },
];

const PROVIDER_DELAY_MS = 300;

const waitForProvider = (): Promise<void> => {
  return new Promise((resolve) => {
    setTimeout(resolve, PROVIDER_DELAY_MS);
  });
};

/**
 * Мок-адаптер OAuth-провайдеров. Возвращает детерминированную личность
 * провайдера; при переходе на бэкенд заменяется реальным редиректом.
 */
export const signInWithProvider = async (
  providerId: SocialProvider,
): Promise<{ user: SessionUser; token: string }> => {
  const config = SOCIAL_PROVIDERS.find((provider) => provider.id === providerId);
  if (!config) {
    throw new AuthError('Провайдер входа недоступен');
  }

  await waitForProvider();

  return loginOrRegisterProviderUser({
    provider: config.id,
    providerId: config.id,
    firstName: config.firstName,
    lastName: config.lastName,
    email: config.email,
  });
};
