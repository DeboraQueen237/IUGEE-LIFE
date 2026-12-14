/**
 * Adaptateur API Django REST Framework pour KEYCE LIFE.
 * Lorsque NEXT_PUBLIC_API_URL est configuré, les requêtes ciblent le backend Django.
 * En mode autonome/déploiement statique, le moteur local persistant assure l'ensemble des règles métier.
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "";

export function isRemoteApiEnabled(): boolean {
  return Boolean(API_BASE_URL);
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit & { token?: string } = {}
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error("API distante non configurée (mode autonome actif).");
  }
  const { token, headers, ...rest } = options;
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: `Erreur HTTP ${res.status}` }));
    throw new Error(body.detail || `Erreur HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const KeyceApiEndpoints = {
  login: "/auth/login/",
  logout: "/auth/logout/",
  me: "/auth/me/",
  clubs: "/clubs/",
  clubReview: (id: string | number) => `/clubs/${id}/review/`,
  clubApprove: (id: string | number) => `/clubs/${id}/approve/`,
  clubJoin: (id: string | number) => `/clubs/${id}/join/`,
  myMemberships: "/me/memberships/",
  events: "/events/",
  eventRegister: (id: string | number) => `/events/${id}/register/`,
  attendanceQr: (id: string | number) => `/events/${id}/attendance/qr/`,
  attendanceScan: (id: string | number) => `/events/${id}/attendance/scan/`,
  budgets: "/budgets/",
  expenses: "/expenses/",
  expenseReview: (id: string | number) => `/expenses/${id}/review/`,
  expenseApprove: (id: string | number) => `/expenses/${id}/approve/`,
  expensePay: (id: string | number) => `/expenses/${id}/pay/`,
  transactions: "/transactions/",
  transactionCorrect: (id: string | number) => `/transactions/${id}/correct/`,
  professionals: "/professionals/",
  pressArticles: "/press/articles/",
  pressModerate: (id: string | number) => `/press/articles/${id}/moderate/`,
  auditLogs: "/audit/logs/",
};
