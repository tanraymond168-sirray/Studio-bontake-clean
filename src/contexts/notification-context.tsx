

"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { getAuditLogs, AuditLog } from '@/services/audit';
import { getAnnouncements, Announcement } from '@/services/documents';
import { formatDistanceToNow } from 'date-fns';
import { useUser } from './user-context';

export type UiNotification = {
    type: string;
    content: string;
    time: string;
    href?: string;
};

const formatAuditLogAsNotification = (log: AuditLog): UiNotification => {
    let type = 'Update';
    let href: string | undefined = undefined;

    switch (log.action) {
        case 'APPROVE':
            type = 'Expense Approved';
            break;
        case 'REJECT':
            type = 'Expense Rejected';
            break;
        case 'PAID':
        case 'UPDATE':
            if (log.details.toLowerCase().includes('paid')) {
                type = 'Payment Sent';
            }
            break;
        case 'SUBMIT':
            type = 'New Submission for Approval';
            href = '/control/approvals';
            break;
    }
    
    if (log.entityType === 'Corporate Card' && log.details.includes('reconciliation')) {
        type = 'Reconciliation Needed';
        href = '/expenses/corporate-card';
    }


    return {
        type,
        content: log.details,
        time: formatDistanceToNow(new Date(log.timestamp), { addSuffix: true }),
        href,
    };
};


interface NotificationContextType {
  announcements: Announcement[];
  transactionNotifications: UiNotification[];
  fetchAnnouncements: () => Promise<void>;
  fetchTransactionNotifications: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider = ({ children }: { children: ReactNode }) => {
    const { companyId } = useUser();
    const [announcements, setAnnouncements] = useState<Announcement[]>([]);
    const [transactionNotifications, setTransactionNotifications] = useState<UiNotification[]>([]);

    const fetchAnnouncements = useCallback(async () => {
        try {
            const fetchedAnnouncements = await getAnnouncements(companyId);
            setAnnouncements(fetchedAnnouncements);
        } catch (error) {
             console.error("Failed to fetch announcements:", error);
        }
    }, [companyId]);

     const fetchTransactionNotifications = useCallback(async () => {
        try {
            const logs = await getAuditLogs({
                action: 'APPROVE,REJECT,PAID,SUBMIT,UPDATE',
            });
            const relevantLogs = logs.filter(log =>
                log.entityType.toLowerCase().includes('expense') ||
                log.entityType.toLowerCase().includes('reimbursement') ||
                log.entityType.toLowerCase().includes('bill') ||
                (log.action === 'UPDATE' && log.details.toLowerCase().includes('paid')) ||
                log.action === 'SUBMIT'
            ).slice(0, 5);
            
            setTransactionNotifications(relevantLogs.map(formatAuditLogAsNotification));
        } catch (error) {
            console.error("Failed to fetch notifications:", error);
        }
    }, []);

    useEffect(() => {
        fetchAnnouncements();
        fetchTransactionNotifications();
    }, [fetchAnnouncements, fetchTransactionNotifications]);


  return (
    <NotificationContext.Provider value={{ announcements, transactionNotifications, fetchAnnouncements, fetchTransactionNotifications }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
