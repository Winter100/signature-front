import type { ReactElement, ReactNode } from "react";
import { AuthRoute } from "@/app/_features/components/auth-route";

const AdminLayout = ({ children }: Readonly<{ children: ReactNode }>): ReactElement => (
  <AuthRoute access="admin">{children}</AuthRoute>
);

export default AdminLayout;
