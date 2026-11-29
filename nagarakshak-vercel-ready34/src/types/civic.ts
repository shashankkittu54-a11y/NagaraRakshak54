export type UserRole = 'citizen' | 'agent' | 'admin';

export type LanguageCode = 'en' | 'kn' | 'hi';

export type ReportCategory =
  | 'Garbage'
  | 'Pothole'
  | 'Drainage'
  | 'Streetlight'
  | 'Water leakage'
  | 'Road damage'
  | 'Pollution'
  | 'Traffic issue'
  | 'Tree or park issue'
  | 'Footpath issue'
  | 'Public sanitation'
  | 'Illegal dumping'
  | 'Encroachment'
  | 'Public safety'
  | 'Other';

export type ReportSeverity = 'Low' | 'Medium' | 'High' | 'Critical';

export type ReportStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Verified'
  | 'Assigned'
  | 'Work in Progress'
  | 'Awaiting Materials'
  | 'Resolved'
  | 'Reopened'
  | 'Rejected'
  | 'Duplicate';

export type RewardStatus =
  | 'Pending verification'
  | 'Approved'
  | 'Processing'
  | 'Paid'
  | 'Not eligible'
  | 'Rejected';

export type BadgeName =
  | 'First Responder'
  | 'Clean Street Champion'
  | 'Green Guardian'
  | 'Civic Detective'
  | 'Community Helper'
  | 'Bengaluru Builder'
  | 'Problem Solver'
  | 'Verified Contributor';

export type ScreenRoute =
  | 'landing'
  | 'auth-citizen'
  | 'auth-official'
  | 'forgot-password'
  | 'onboarding'
  | 'citizen-home'
  | 'civicsight-create'
  | 'civicsight-preview'
  | 'civicsight-success'
  | 'discover'
  | 'issue-detail'
  | 'map'
  | 'resolved'
  | 'rewards'
  | 'reward-detail'
  | 'profile'
  | 'notifications'
  | 'agent-dashboard'
  | 'agent-queue'
  | 'agent-report-detail'
  | 'agents-directory'
  | 'agent-public-profile'
  | 'admin-dashboard'
  | 'admin-users'
  | 'admin-departments'
  | 'admin-moderation'
  | 'admin-analytics'
  | 'help'
  | 'privacy'
  | 'terms'
  | 'offline'
  | 'not-found';

export interface Ward {
  id: string;
  number: number;
  name: string;
  zoneId: string;
  zoneName: string;
  lat: number;
  lng: number;
  mapX: number; // 0-100 percentage on Bengaluru ward canvas
  mapY: number; // 0-100 percentage on Bengaluru ward canvas
  activeIssues: number;
  resolvedIssues: number;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  description: string;
  slaHours: number;
  headOfficer: string;
  activeAgents: number;
  resolutionRate: number;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole | 'system';
  action: string;
  fromStatus?: ReportStatus;
  toStatus?: ReportStatus;
  note?: string;
}

export interface ReportComment {
  id: string;
  authorName: string;
  authorRole: UserRole;
  isOfficialUpdate: boolean;
  departmentBadge?: string;
  body: string;
  createdAt: string;
  replies?: ReportComment[];
}

export interface BeforeAfterEvidence {
  beforeUrl?: string;
  afterUrl?: string;
  workCompletedSummary: string;
  resolutionDate: string;
  officerName: string;
  departmentName: string;
  adminApproved: boolean;
  citizenConfirmedCount: number;
  citizenDisputeCount: number;
  averageRating: number;
}

export interface CivicReport {
  id: string;
  complaintId: string; // e.g., BRU-CIV-2026-000123
  title: string;
  description: string;
  category: ReportCategory;
  severity: ReportSeverity;
  status: ReportStatus;
  isUrgent: boolean;
  isAnonymous: boolean;
  privacyMaskedLocation: boolean;
  reporterId: string;
  reporterName: string;
  reporterHandle: string;
  reporterVerified: boolean;
  city: string;
  wardId: string;
  wardName: string;
  zoneName: string;
  addressLabel: string;
  lat: number;
  lng: number;
  mapX: number;
  mapY: number;
  distanceKm: number;
  departmentId: string;
  departmentName: string;
  assignedAgentId?: string;
  assignedAgentName?: string;
  estimatedCompletion?: string;
  mediaType: 'image' | 'video';
  mediaUrl?: string;
  mediaBytes?: number;
  locationTagged?: boolean;
  locationAddress?: string;
  videoDurationSec?: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  supportersCount: number;
  affectedCount: number;
  communityVerifications: number;
  comments: ReportComment[];
  auditTimeline: AuditEntry[];
  duplicateOfId?: string;
  duplicateCount: number;
  internalNotes?: string[];
  evidence?: BeforeAfterEvidence;
  isDemoData: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  verified: boolean;
  approved: boolean;
  city: string;
  wardId: string;
  wardName: string;
  departmentId?: string;
  staffId?: string;
  points: number;
  badges: BadgeName[];
  joinedAt: string;
  notificationPrefs: {
    inApp: boolean;
    email: boolean;
    sms: boolean;
    push: boolean;
    whatsapp: boolean;
  };
  privacyPrefs: {
    maskHomeAddress: boolean;
    defaultAnonymous: boolean;
  };
}

export interface RewardTransaction {
  id: string;
  title: string;
  type: 'Digital Points' | 'Badge' | 'Certificate' | 'Partner Coupon' | 'Public Appreciation' | 'Policy Cash Grant' | 'Civic Perk';
  pointsDelta: number;
  cashValueInr?: number;
  status: RewardStatus;
  reason: string;
  complaintId?: string;
  createdAt: string;
  policyNote: string;
}

export interface RewardCatalogItem {
  id: string;
  title: string;
  partner: string;
  type: 'Partner Coupon' | 'Certificate' | 'Civic Perk' | 'Policy Cash Grant';
  pointsCost: number;
  description: string;
  eligibilityNote: string;
  requiresAdminApproval: boolean;
  available: boolean;
}

export interface CivicNotification {
  id: string;
  type:
    | 'report_submitted'
    | 'report_verified'
    | 'report_rejected'
    | 'report_assigned'
    | 'status_changed'
    | 'info_requested'
    | 'work_started'
    | 'work_completed'
    | 'reopened'
    | 'reward_approved'
    | 'reward_paid'
    | 'new_comment'
    | 'support_received'
    | 'nearby_critical'
    | 'campaign'
    | 'municipal_announcement';
  title: string;
  message: string;
  complaintId?: string;
  createdAt: string;
  read: boolean;
  channel: 'In-App' | 'Email' | 'SMS' | 'Push';
}

export interface CommunityCampaign {
  id: string;
  title: string;
  wardName: string;
  dateLabel: string;
  category: string;
  participants: number;
  targetParticipants: number;
  joined: boolean;
  description: string;
}

export interface CommunityPoll {
  id: string;
  question: string;
  wardName: string;
  closesAt: string;
  votedOptionId?: string;
  options: { id: string; label: string; votes: number }[];
}

export interface ModerationItem {
  id: string;
  reportId: string;
  complaintId: string;
  reason:
    | 'Spam'
    | 'Fake report'
    | 'Abusive language'
    | 'Personal data exposure'
    | 'Defamation'
    | 'Political campaigning'
    | 'Dangerous content'
    | 'Duplicate report'
    | 'Irrelevant content';
  flaggedBy: string;
  excerpt: string;
  status: 'Open' | 'Removed' | 'Dismissed' | 'Redacted';
  createdAt: string;
}

export interface AIAnalysisResult {
  suggestedCategory: ReportCategory;
  suggestedTitle: string;
  suggestedDepartmentId: string;
  suggestedDepartmentName: string;
  suggestedSeverity: ReportSeverity;
  qualityWarning: string | null;
  authenticityFlag: string | null;
  duplicateCandidates: { complaintId: string; title: string; wardName: string; similarityNote: string }[];
  source: 'gemini' | 'heuristic';
  diagnosticNote?: string;
}

export interface AgentUpdateRecord {
  id: string;
  reportId: string;
  complaintId: string;
  title: string;
  wardName: string;
  summary: string;
  updatedAt: string;
  resolved: boolean;
}

export interface AgentAccount {
  id: string;
  name: string;
  staffId: string;
  departmentId: string;
  departmentName: string;
  zoneName: string;
  points: number;
  stars: number;
  accuracyPercent: number;
  solvedCount: number;
  supportersCount: number;
  verified: boolean;
  bio: string;
  recentUpdates: AgentUpdateRecord[];
}
