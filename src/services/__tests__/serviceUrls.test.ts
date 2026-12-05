import axios from "axios";
import { afterEach, describe, expect, it } from "vitest";
import { ADMIN_ENDPOINTS } from "@/services/adminService";
import { ANALYSIS_ENDPOINTS, analysisService } from "@/services/analysisService";
import { httpClient } from "@/services/apiClient";
import { AUTH_ENDPOINTS, authService } from "@/services/authService";
import { DASHBOARD_ENDPOINTS, dashboardService } from "@/services/dashboardService";
import { FILE_ENDPOINTS, fileService } from "@/services/fileService";
import { GOVERNANCE_ENDPOINTS } from "@/services/governanceService";
import { INCIDENT_ENDPOINTS } from "@/services/incidentService";
import { OBSERVABILITY_ENDPOINTS } from "@/services/observabilityService";
import { SOC_ENDPOINTS } from "@/services/socService";
import { INTEL_ENDPOINTS } from "@/services/threatIntelService";
import { THREAT_ENDPOINTS, threatService } from "@/services/threatService";
import { getApiRootUrl, resolveApiConfig } from "@/utils/apiConfig";

type EndpointEntry = string | ((...args: never[]) => string);

function materializeEndpoints(
  group: Record<string, EndpointEntry>,
  sampleArgs: string[] = ["id-1", "id-2"],
): Array<{ key: string; relativePath: string }> {
  return Object.entries(group).map(([key, entry]) => ({
    key,
    relativePath:
      typeof entry === "function" ? (entry as (...args: string[]) => string)(...sampleArgs) : entry,
  }));
}

describe("API Service URL Resolution & Path Consistency", () => {
  const RAW_BASE = "https://host/api/v1";
  const resolved = resolveApiConfig(RAW_BASE, true, false);
  const client = axios.create({ baseURL: resolved.baseUrl });

  const originalBaseURL = httpClient.defaults.baseURL;
  const originalAdapter = httpClient.defaults.adapter;

  afterEach(() => {
    httpClient.defaults.baseURL = originalBaseURL;
    httpClient.defaults.adapter = originalAdapter;
  });

  const serviceEndpointGroups: Array<{
    serviceName: string;
    endpoints: Record<string, EndpointEntry>;
  }> = [
    { serviceName: "authService", endpoints: AUTH_ENDPOINTS },
    { serviceName: "dashboardService", endpoints: DASHBOARD_ENDPOINTS },
    { serviceName: "fileService", endpoints: FILE_ENDPOINTS },
    { serviceName: "analysisService", endpoints: ANALYSIS_ENDPOINTS },
    { serviceName: "threatService", endpoints: THREAT_ENDPOINTS },
    { serviceName: "adminService", endpoints: ADMIN_ENDPOINTS },
    { serviceName: "governanceService", endpoints: GOVERNANCE_ENDPOINTS },
    { serviceName: "incidentService", endpoints: INCIDENT_ENDPOINTS },
    { serviceName: "observabilityService", endpoints: OBSERVABILITY_ENDPOINTS },
    { serviceName: "socService", endpoints: SOC_ENDPOINTS },
    { serviceName: "threatIntelService", endpoints: INTEL_ENDPOINTS },
  ];

  it("resolves every endpoint across all 11 services under https://host/api/v1 with zero /v1/v1 duplication", () => {
    expect(resolved.baseUrl).toBe("https://host/api/v1");
    expect(resolved.warnings).toEqual([]);

    for (const { serviceName, endpoints } of serviceEndpointGroups) {
      for (const { key, relativePath } of materializeEndpoints(endpoints)) {
        expect(relativePath.startsWith("/"), `${serviceName}.${key}`).toBe(true);
        expect(relativePath.startsWith("/v1"), `${serviceName}.${key} must not add /v1`).toBe(
          false,
        );

        const finalUrl = client.getUri({ url: relativePath });
        expect(
          finalUrl.startsWith("https://host/api/v1/"),
          `${serviceName}.${key} -> ${finalUrl}`,
        ).toBe(true);
        expect(finalUrl.includes("/v1/v1"), `${serviceName}.${key} -> ${finalUrl}`).toBe(false);
        expect(finalUrl.replace("https://", "").includes("//"), `${serviceName}.${key}`).toBe(
          false,
        );
      }
    }
  });

  it("asserts exact final URLs for authService", () => {
    expect(client.getUri({ url: AUTH_ENDPOINTS.register })).toBe(
      "https://host/api/v1/auth/register",
    );
    expect(client.getUri({ url: AUTH_ENDPOINTS.login })).toBe("https://host/api/v1/auth/login");
    expect(client.getUri({ url: AUTH_ENDPOINTS.oauthExchange })).toBe(
      "https://host/api/v1/auth/oauth/exchange",
    );
    expect(client.getUri({ url: AUTH_ENDPOINTS.forgotPassword })).toBe(
      "https://host/api/v1/auth/forgot-password",
    );
    expect(client.getUri({ url: AUTH_ENDPOINTS.resetPassword })).toBe(
      "https://host/api/v1/auth/reset-password",
    );
    expect(client.getUri({ url: AUTH_ENDPOINTS.verifyEmail })).toBe(
      "https://host/api/v1/auth/verify-email",
    );
    expect(client.getUri({ url: AUTH_ENDPOINTS.resendVerification })).toBe(
      "https://host/api/v1/auth/resend-verification",
    );
    expect(client.getUri({ url: AUTH_ENDPOINTS.refresh })).toBe("https://host/api/v1/auth/refresh");
    expect(client.getUri({ url: AUTH_ENDPOINTS.logout })).toBe("https://host/api/v1/auth/logout");
    expect(client.getUri({ url: AUTH_ENDPOINTS.me })).toBe("https://host/api/v1/auth/me");
    expect(client.getUri({ url: AUTH_ENDPOINTS.changePassword })).toBe(
      "https://host/api/v1/auth/change-password",
    );
    expect(client.getUri({ url: AUTH_ENDPOINTS.deleteAccount })).toBe(
      "https://host/api/v1/auth/account",
    );
  });

  it("asserts exact final URLs for dashboardService", () => {
    expect(client.getUri({ url: DASHBOARD_ENDPOINTS.summary })).toBe(
      "https://host/api/v1/dashboard/summary",
    );
    expect(client.getUri({ url: DASHBOARD_ENDPOINTS.charts })).toBe(
      "https://host/api/v1/dashboard/charts",
    );
    expect(client.getUri({ url: DASHBOARD_ENDPOINTS.recentAnalysis })).toBe(
      "https://host/api/v1/dashboard/recent-analysis",
    );
    expect(client.getUri({ url: DASHBOARD_ENDPOINTS.recentThreats })).toBe(
      "https://host/api/v1/dashboard/recent-threats",
    );
    expect(client.getUri({ url: DASHBOARD_ENDPOINTS.activity })).toBe(
      "https://host/api/v1/dashboard/activity",
    );
    expect(client.getUri({ url: DASHBOARD_ENDPOINTS.systemHealth })).toBe(
      "https://host/api/v1/dashboard/system-health",
    );
  });

  it("asserts exact final URLs for fileService", () => {
    expect(client.getUri({ url: FILE_ENDPOINTS.base })).toBe("https://host/api/v1/files");
    expect(client.getUri({ url: FILE_ENDPOINTS.upload })).toBe("https://host/api/v1/files/upload");
    expect(client.getUri({ url: FILE_ENDPOINTS.byId("f-42") })).toBe(
      "https://host/api/v1/files/f-42",
    );
  });

  it("asserts exact final URLs for analysisService", () => {
    expect(client.getUri({ url: ANALYSIS_ENDPOINTS.base })).toBe("https://host/api/v1/analysis");
    expect(client.getUri({ url: ANALYSIS_ENDPOINTS.start("f-42") })).toBe(
      "https://host/api/v1/analysis/start/f-42",
    );
    expect(client.getUri({ url: ANALYSIS_ENDPOINTS.byId("a-7") })).toBe(
      "https://host/api/v1/analysis/a-7",
    );
    expect(client.getUri({ url: ANALYSIS_ENDPOINTS.summary("a-7") })).toBe(
      "https://host/api/v1/analysis/a-7/summary",
    );
    expect(client.getUri({ url: ANALYSIS_ENDPOINTS.packets("a-7") })).toBe(
      "https://host/api/v1/analysis/a-7/packets",
    );
    expect(client.getUri({ url: ANALYSIS_ENDPOINTS.packetById("a-7", "p-9") })).toBe(
      "https://host/api/v1/analysis/a-7/packets/p-9",
    );
  });

  it("asserts exact final URLs for threatService", () => {
    expect(client.getUri({ url: THREAT_ENDPOINTS.base })).toBe("https://host/api/v1/threats");
    expect(client.getUri({ url: THREAT_ENDPOINTS.stats })).toBe(
      "https://host/api/v1/threats/stats",
    );
    expect(client.getUri({ url: THREAT_ENDPOINTS.rules })).toBe(
      "https://host/api/v1/threats/rules",
    );
    expect(client.getUri({ url: THREAT_ENDPOINTS.byId("t-3") })).toBe(
      "https://host/api/v1/threats/t-3",
    );
  });

  it("asserts exact final URLs for deferred services (admin, governance, incident, observability, soc, threatIntel)", () => {
    expect(client.getUri({ url: ADMIN_ENDPOINTS.overview })).toBe(
      "https://host/api/v1/admin/overview",
    );
    expect(client.getUri({ url: GOVERNANCE_ENDPOINTS.executiveOverview })).toBe(
      "https://host/api/v1/governance/executive/overview",
    );
    expect(client.getUri({ url: INCIDENT_ENDPOINTS.list })).toBe("https://host/api/v1/incidents");
    expect(client.getUri({ url: OBSERVABILITY_ENDPOINTS.health })).toBe(
      "https://host/api/v1/ops/health",
    );
    expect(client.getUri({ url: SOC_ENDPOINTS.alerts })).toBe("https://host/api/v1/soc/alerts");
    expect(client.getUri({ url: INTEL_ENDPOINTS.landscape })).toBe(
      "https://host/api/v1/intel/landscape",
    );
  });

  it("dispatches live service calls through httpClient with exact /api/v1 URLs and zero /v1/v1", async () => {
    const capturedUrls: string[] = [];
    httpClient.defaults.baseURL = resolved.baseUrl;
    httpClient.defaults.adapter = async (config) => {
      capturedUrls.push(axios.getUri({ baseURL: config.baseURL, url: config.url }));
      return {
        data: { success: true, data: {} },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    };

    await authService.currentUser();
    await dashboardService.summary();
    await fileService.list();
    await analysisService.list();
    await threatService.list();

    expect(capturedUrls).toEqual([
      "https://host/api/v1/auth/me",
      "https://host/api/v1/dashboard/summary",
      "https://host/api/v1/files",
      "https://host/api/v1/analysis",
      "https://host/api/v1/threats",
    ]);
    for (const url of capturedUrls) {
      expect(url.includes("/v1/v1")).toBe(false);
    }
  });

  it("resolves OAuth2 authorization URL against API root without /v1", () => {
    expect(getApiRootUrl("https://host/api/v1")).toBe("https://host/api");
    expect(`${getApiRootUrl("https://host/api/v1")}/oauth2/authorization/google`).toBe(
      "https://host/api/oauth2/authorization/google",
    );
  });
});
