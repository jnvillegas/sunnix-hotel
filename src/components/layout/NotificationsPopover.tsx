'use client';

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  useTransition,
  useSyncExternalStore,
} from 'react';
import { useRouter } from 'next/navigation';
import { Popover } from '@base-ui/react/popover';
import {
  Bell,
  AlertTriangle,
  Clock,
  Sparkles,
  CheckCheck,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  getNotificacionesOperativasAction,
  type NotificacionOperativa,
  type NotificacionSeveridad,
} from '@/actions/notificaciones';

const READ_STORAGE_KEY = 'sunnix_read_notifications_v1';
const READ_STORAGE_EVENT = 'sunnix-read-notifications-change';
const REFRESH_INTERVAL_MS = 60_000;
const EMPTY_READ_IDS: string[] = [];

let cachedRaw: string | null = null;
let cachedParsed: string[] = EMPTY_READ_IDS;

function getReadIdsSnapshot(): string[] {
  try {
    const raw = window.localStorage.getItem(READ_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_READ_IDS;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : EMPTY_READ_IDS;
    return cachedParsed;
  } catch {
    return EMPTY_READ_IDS;
  }
}

function getServerReadIdsSnapshot(): string[] {
  return EMPTY_READ_IDS;
}

function subscribeReadIds(callback: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === READ_STORAGE_KEY) callback();
  };
  window.addEventListener('storage', handleStorage);
  window.addEventListener(READ_STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(READ_STORAGE_EVENT, callback);
  };
}

interface NotificationsPopoverProps {
  initialNotifications?: NotificacionOperativa[];
}

function getSeverityIcon(severidad: NotificacionSeveridad) {
  switch (severidad) {
    case 'critical':
      return <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />;
    case 'warning':
      return <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />;
    case 'info':
      return <Sparkles className="w-4 h-4 text-primary shrink-0 mt-0.5" />;
  }
}

export function NotificationsPopover({
  initialNotifications = [],
}: NotificationsPopoverProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] =
    useState<NotificacionOperativa[]>(initialNotifications);
  const readIds = useSyncExternalStore(
    subscribeReadIds,
    getReadIdsSnapshot,
    getServerReadIdsSnapshot
  );
  const [isRefreshing, startRefresh] = useTransition();
  const lastFetchAtRef = useRef<number>(0);

  const persistReadIds = useCallback((nextIds: string[]) => {
    try {
      window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(nextIds.slice(-100)));
      window.dispatchEvent(new Event(READ_STORAGE_EVENT));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const refreshNotifications = useCallback(() => {
    startRefresh(async () => {
      try {
        const latest = await getNotificacionesOperativasAction();
        lastFetchAtRef.current = Date.now();
        setNotifications(latest);
      } catch {
        // Keep previous notifications on transient failure
      }
    });
  }, []);

  useEffect(() => {
    lastFetchAtRef.current = Date.now();
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const stopPolling = () => {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    const startPolling = () => {
      if (intervalId !== null || document.hidden) return;
      intervalId = setInterval(() => {
        if (!document.hidden) {
          refreshNotifications();
        }
      }, REFRESH_INTERVAL_MS);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopPolling();
      } else {
        if (Date.now() - lastFetchAtRef.current >= REFRESH_INTERVAL_MS) {
          refreshNotifications();
        }
        startPolling();
      }
    };

    startPolling();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [refreshNotifications]);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      refreshNotifications();
    }
  };

  const readSet = new Set(readIds);
  const unreadCount = notifications.filter((n) => !readSet.has(n.id)).length;

  const markAsRead = (id: string) => {
    if (readSet.has(id)) return;
    persistReadIds([...readIds, id]);
  };

  const markAllAsRead = () => {
    const merged = Array.from(new Set([...readIds, ...notifications.map((n) => n.id)]));
    persistReadIds(merged);
  };

  const handleSelectNotification = (item: NotificacionOperativa) => {
    markAsRead(item.id);
    setOpen(false);
    router.push(item.href);
  };

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="relative rounded-xl cursor-pointer"
            title="Notificaciones del hotel"
            aria-label={
              unreadCount > 0
                ? `Notificaciones del hotel (${unreadCount} sin leer)`
                : 'Notificaciones del hotel'
            }
          />
        }
      >
        <Bell className="size-4" />
        {unreadCount > 0 && (
          <span className="min-w-4 h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold leading-none flex items-center justify-center absolute -top-1 -right-1 ring-2 ring-sidebar">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
          <Popover.Popup className="w-[min(20rem,calc(100vw-1.5rem))] sm:w-96 rounded-xl bg-popover text-popover-foreground border border-border shadow-lg overflow-hidden outline-none data-[starting-style]:opacity-0 data-[starting-style]:scale-95 data-[ending-style]:opacity-0 data-[ending-style]:scale-95 transition-all duration-100">
            {/* Header */}
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-border bg-secondary/40">
              <div className="flex items-center gap-2">
                <Popover.Title className="text-xs font-bold text-foreground">
                  Alertas operativas
                </Popover.Title>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-destructive/15 text-destructive text-[10px] font-bold">
                    {unreadCount} nuevas
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={refreshNotifications}
                  disabled={isRefreshing}
                  title="Actualizar alertas"
                  aria-label="Actualizar alertas"
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                </button>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    title="Marcar todas como leídas"
                    className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Leídas</span>
                  </button>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center space-y-2">
                  <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                  <p className="text-xs font-semibold text-foreground">Todo en orden</p>
                  <p className="text-[11px] text-muted-foreground">
                    No hay habitaciones vencidas, en limpieza ni alertas pendientes.
                  </p>
                </div>
              ) : (
                notifications.map((item) => {
                  const isUnread = !readSet.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectNotification(item)}
                      className={`w-full text-left px-3.5 py-3 flex items-start gap-2.5 hover:bg-accent/70 transition-colors cursor-pointer ${
                        isUnread ? 'bg-primary/[0.04]' : 'opacity-75'
                      }`}
                    >
                      {getSeverityIcon(item.severidad)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-foreground truncate">
                            {item.titulo}
                          </p>
                          {isUnread && (
                            <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                          {item.descripcion}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
