// The Friend Desk (trading and battles with friends). The full version is in this file once the relay is wired up.
import { say } from '../engine/ui';

export async function linkDesk(): Promise<void> {
  await say('The Friend Desk is being set up. Come back soon.', { who: 'Friend Desk' });
}
