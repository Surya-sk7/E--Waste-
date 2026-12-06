import React, { createContext, useCallback, useMemo, useState } from 'react';
import { NotificationCategory, NotificationItem } from '../types';
import { storageService } from '../services/storageService';

const NOTIF_KEY = 'central_notifications_v1';

const INITIAL_CENTRAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'New Recycler Offer Received',
    message: 'GreenCore Circular Refineries offered $615 for MacBook Pro 16" M1 Max.',
    timestamp: '12 mins ago',
    read: false,
    type: 'success',
    category: 'New Offer',
  },
  {
    id: 'notif-2',
    title: 'Offer Accepted (ORD-8801)',
    message: 'Your $980 offer acceptance locked terms with Pacific Volt Battery & PCB Lab.',
    timestamp: '1 hour ago',
    read: false,
    type: 'info',
    category: 'Offer Accepted',
  },
  {
    id: 'notif-3',
    title: 'Pickup Scheduled (PKP-501)',
    message: 'Collection partner assigned for Dec 8, 10:00 AM – 12:00 PM.',
    timestamp: '2 hours ago',
    read: false,
    type: 'info',
    category: 'Pickup Scheduled',
  },
  {
    id: 'notif-4',
    title: 'Pickup Completed (ASN-695)',
    message: 'Samsung Galaxy Tab S8 Lot collected and handed over for facility intake.',
    timestamp: '1 day ago',
    read: true,
    type: 'success',
    category: 'Pickup Completed',
  },
  {
    id: 'notif-5',
    title: 'Processing Update (ORD-8799)',
    message: 'Facility inspection completed; 8 units classified under Refurbishment.',
    timestamp: '2 days ago',
    read: true,
    type: 'info',
    category: 'Processing Update',
  },
  {
    id: 'notif-6',
    title: 'Acknowledgement Available (ACK-9921)',
    message: 'Platform-issued recycling acknowledgement ready for download.',
    timestamp: '4 days ago',
    read: true,
    type: 'success',
    category: 'Certificate Ready',
  },
  {
    id: 'notif-7',
    title: 'Account Verification Status',
    message: 'Business verification documents are under admin review.',
    timestamp: '5 days ago',
    read: true,
    type: 'warning',
    category: 'Account Verification',
  },
];

interface AddNotificationInput {
  title: string;
  message: string;
  type?: NotificationItem['type'];
  category: NotificationCategory;
}

interface NotificationContextValue {
  notifications: NotificationItem[];
  unreadCount: number;
  addNotification: (input: AddNotificationInput) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
}

export const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    storageService.get<NotificationItem[]>(NOTIF_KEY, INITIAL_CENTRAL_NOTIFICATIONS)
  );

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );

  const addNotification = useCallback((input: AddNotificationInput) => {
    setNotifications((prev) => {
      const next: NotificationItem[] = [
        {
          id: `notif-${Date.now()}`,
          title: input.title,
          message: input.message,
          timestamp: 'Just now',
          read: false,
          type: input.type ?? 'info',
          category: input.category,
        },
        ...prev,
      ];
      storageService.set(NOTIF_KEY, next);
      return next;
    });
  }, []);

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) => {
      const next = prev.map((item) => (item.id === id ? { ...item, read: true } : item));
      storageService.set(NOTIF_KEY, next);
      return next;
    });
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((item) => ({ ...item, read: true }));
      storageService.set(NOTIF_KEY, next);
      return next;
    });
  }, []);

  return (
    <NotificationContext.Provider
      value={{ notifications, unreadCount, addNotification, markAsRead, markAllAsRead }}
    >
      {children}
    </NotificationContext.Provider>
  );
};
