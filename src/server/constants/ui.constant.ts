/**
 * Shared UI & feature state constants.
 */

export const WorkspaceRole = {
  OWNER: 'owner',
  ADMIN: 'admin',
  MEMBER: 'member',
  VIEWER: 'viewer',
} as const;

export type WorkspaceRole = (typeof WorkspaceRole)[keyof typeof WorkspaceRole];
export type InviteableWorkspaceRole = Exclude<WorkspaceRole, typeof WorkspaceRole.OWNER>;

export const CalendarCallbackStatus = {
  PROCESSING: 'processing',
  SUCCESS: 'success',
  ERROR: 'error',
} as const;

export type CalendarCallbackStatus =
  (typeof CalendarCallbackStatus)[keyof typeof CalendarCallbackStatus];

export const RecorderState = {
  IDLE: 'idle',
  RECORDING: 'recording',
  PAUSED: 'paused',
  STOPPED: 'stopped',
} as const;

export type RecorderState = (typeof RecorderState)[keyof typeof RecorderState];
