export const TICKET_STATUS = {
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
} as const;

export type TicketStatus =
  (typeof TICKET_STATUS)[keyof typeof TICKET_STATUS];

export const TICKET_PRIORITY = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
} as const;

export type TicketPriority =
  (typeof TICKET_PRIORITY)[keyof typeof TICKET_PRIORITY];

export const TICKET_TYPE = {
  SUPPORT: 'SUPPORT',
  ORDER: 'ORDER',
  INVENTORY: 'INVENTORY',
  QUALITY: 'QUALITY',
  MAINTENANCE: 'MAINTENANCE',
  GENERAL_QUERY: 'GENERAL_QUERY',
} as const;

export type TicketType = (typeof TICKET_TYPE)[keyof typeof TICKET_TYPE];

export const TICKET_HISTORY_EVENT = {
  CREATED: 'CREATED',
  ASSIGNED: 'ASSIGNED',
  STATUS_CHANGED: 'STATUS_CHANGED',
  COMMENT_ADDED: 'COMMENT_ADDED',
  CLOSED: 'CLOSED',
} as const;

export type TicketHistoryEvent =
  (typeof TICKET_HISTORY_EVENT)[keyof typeof TICKET_HISTORY_EVENT];
