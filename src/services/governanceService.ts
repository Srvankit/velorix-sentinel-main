import { api } from "./apiClient";
import type {
  AuditOverview,
  BoardBriefing,
  ExecutiveAnalyticsData,
  ExecutiveOverviewData,
  FrameworkAssessment,
  FrameworkId,
  ReportBuilderRequest,
  ReportSummary,
  ScheduledReport,
} from "@/types/governance";

/**
 * Executive Reporting & Compliance endpoints.
 *
 * The Spring Boot backend does not implement these yet. Contracts are frozen so
 * every governance surface flips from "Awaiting Live Security Data" to real
 * figures by setting `GOVERNANCE_BACKEND_READY` to true — no component edits.
 */
export const GOVERNANCE_ENDPOINTS = {
  executiveOverview: "/governance/executive/overview",
  executiveAnalytics: "/governance/executive/analytics",
  boardBriefing: "/governance/executive/board",
  reports: "/governance/reports",
  reportById: (id: string) => `/governance/reports/${id}`,
  generateReport: "/governance/reports/generate",
  exportReport: (id: string) => `/governance/reports/${id}/export`,
  schedules: "/governance/reports/schedules",
  scheduleById: (id: string) => `/governance/reports/schedules/${id}`,
  compliance: "/governance/compliance",
  complianceFramework: (framework: FrameworkId) => `/governance/compliance/${framework}`,
  risk: "/governance/risk",
  riskRegister: "/governance/risk/register",
  audit: "/governance/audit",
  auditEvidence: "/governance/audit/evidence",
  exportJobs: "/governance/exports",
} as const;

/** Flip to `true` when the governance endpoints ship. */
export const GOVERNANCE_BACKEND_READY = false;

/** Flip to `true` when document rendering / delivery is implemented. */
export const GOVERNANCE_EXPORT_READY = false;

export const governanceService = {
  getExecutiveOverview: (signal?: AbortSignal) =>
    api.get<ExecutiveOverviewData>(GOVERNANCE_ENDPOINTS.executiveOverview, { signal }),

  getExecutiveAnalytics: (signal?: AbortSignal) =>
    api.get<ExecutiveAnalyticsData>(GOVERNANCE_ENDPOINTS.executiveAnalytics, { signal }),

  getBoardBriefing: (signal?: AbortSignal) =>
    api.get<BoardBriefing>(GOVERNANCE_ENDPOINTS.boardBriefing, { signal }),

  listReports: (signal?: AbortSignal) =>
    api.get<ReportSummary[]>(GOVERNANCE_ENDPOINTS.reports, { signal }),

  getReport: (id: string, signal?: AbortSignal) =>
    api.get<ReportSummary>(GOVERNANCE_ENDPOINTS.reportById(id), { signal }),

  generateReport: (request: ReportBuilderRequest) =>
    api.post<ReportSummary>(GOVERNANCE_ENDPOINTS.generateReport, request),

  listSchedules: (signal?: AbortSignal) =>
    api.get<ScheduledReport[]>(GOVERNANCE_ENDPOINTS.schedules, { signal }),

  listComplianceAssessments: (signal?: AbortSignal) =>
    api.get<FrameworkAssessment[]>(GOVERNANCE_ENDPOINTS.compliance, { signal }),

  getFrameworkAssessment: (framework: FrameworkId, signal?: AbortSignal) =>
    api.get<FrameworkAssessment>(GOVERNANCE_ENDPOINTS.complianceFramework(framework), { signal }),

  getRiskOverview: (signal?: AbortSignal) =>
    api.get<import("@/types/governance").RiskOverview>(GOVERNANCE_ENDPOINTS.risk, { signal }),

  getAuditOverview: (signal?: AbortSignal) =>
    api.get<AuditOverview>(GOVERNANCE_ENDPOINTS.audit, { signal }),
};
