export type ActivityType =
  | 'REQUEST_SENT'
  | 'SIGNATURE_RECEIVED'
  | 'REQUEST_RECEIVED'
  | 'GIFT_SENT'
  | 'APPLICATION_SUBMITTED'
  | 'APPLICATION_REJECTED'
  | 'PROFILE_UPDATED'
  | 'PERSONAL_SIGNATURE_SAVED'
  | 'PERSONAL_SIGNATURE_SAVED_AS_REPRESENTATIVE'
  | 'PERSONAL_SIGNATURE_UPDATED'
  | 'PERSONAL_SIGNATURE_DELETED'
  | 'REPRESENTATIVE_SIGNATURE_SET';

export type RecentActivity = Readonly<{
  type: ActivityType;
  id: number;
  counterpartName: string | null;
  occurredAt: string;
}>;

export type ActivitySummary = Readonly<{
  signRequestCount: number;
  savedSignCount: number;
  receivedSignRequestCount: number;
  recentActivities?: readonly RecentActivity[];
}>;

export const activityListClass =
  'divide-y divide-border rounded-lg outline-1 -outline-offset-1 outline-dashed outline-border';
