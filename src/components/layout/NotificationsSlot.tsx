import { getNotificacionesOperativasAction } from '@/actions/notificaciones';
import { NotificationsPopover } from '@/components/layout/NotificationsPopover';

export async function NotificationsSlot() {
  const notificaciones = await getNotificacionesOperativasAction();
  return <NotificationsPopover initialNotifications={notificaciones} />;
}
