import { isAxiosError, type AxiosRequestConfig } from "axios";
import { apiClient } from "@/lib/api-client";
import { useAuthSession, type AuthSession } from "@/app/_features/providers/auth-provider";

type MemberRequestConfig = Pick<AxiosRequestConfig<unknown>, "url" | "method" | "data" | "signal" | "responseType">;
type MemberResponse<T> = Readonly<{ data: T; session: AuthSession }>;
type MemberRequest = <T>(config: MemberRequestConfig) => Promise<MemberResponse<T>>;

export const useMemberRequest = (): MemberRequest => {
  const { session, renewSession } = useAuthSession();

  return async <T,>(config: MemberRequestConfig): Promise<MemberResponse<T>> => {
    if (!session) throw new Error("Missing session");

    const send = async (activeSession: AuthSession): Promise<MemberResponse<T>> => {
      const { data } = await apiClient.request<T>({
        ...config,
        headers: { Authorization: `Bearer ${activeSession.accessToken}` },
        timeout: 10_000,
      });
      return { data, session: activeSession };
    };

    try {
      return await send(session);
    } catch (error: unknown) {
      if (config.signal?.aborted || !isAxiosError(error) || error.response?.status !== 401) throw error;
      const restored = await renewSession(session);
      if (config.signal?.aborted || !restored) throw error;
      return send(restored);
    }
  };
};
