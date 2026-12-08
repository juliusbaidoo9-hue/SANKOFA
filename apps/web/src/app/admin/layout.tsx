import type { Metadata } from "next";
import "./admin.css";
import { AdminShell } from "./_components/AdminShell";
import { AdminSessionProvider } from "./_lib/session";

export const metadata: Metadata = { title: "Sankofa CMS" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="cms">
      <AdminSessionProvider>
        <AdminShell>{children}</AdminShell>
      </AdminSessionProvider>
    </div>
  );
}
