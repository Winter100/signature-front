"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactElement } from "react";
import { useAuthSession } from "@/app/_features/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { creatorApplicationsPath } from "@/app/mypage/admin/_features/creator-applications";

const menuGroups = [
  {
    id: "account",
    title: "계정",
    items: [
      { href: "/mypage", label: "활동 요약" },
      { href: "/mypage/profile", label: "내 정보" },
    ],
  },
  {
    id: "fan",
    title: "팬",
    items: [
      { href: "/mypage/signatures", label: "보관 중인 사인" },
      { href: "/mypage/sent-requests", label: "보낸 사인 요청" },
    ],
  },
  {
    id: "creator",
    title: "크리에이터",
    items: [
      { href: "/mypage/received-requests", label: "받은 요청" },
      { href: "/mypage/creator", label: "크리에이터 설정" },
    ],
  },
  {
    id: "admin",
    title: "관리자",
    items: [
      { href: creatorApplicationsPath, label: "크리에이터 신청 관리" },
      { href: "/mypage/admin/platforms", label: "플랫폼 관리" },
    ],
  },
] as const;

const CreatorApplicationPath = "/mypage/creator-application";

const MenuLink = ({ href, label, active }: Readonly<{ href: string; label: string; active: boolean }>): ReactElement => (
  <Link
    href={href}
    aria-current={active ? "page" : undefined}
    className={`flex min-h-10 items-center rounded-lg px-3 py-2 text-sm font-bold break-keep ${
      active ? "bg-accent text-accent-foreground" : "text-muted-foreground"
    }`}
  >
    {label}
  </Link>
);

export const MyPageMenu = (): ReactElement => {
  const pathname: string = usePathname();
  const { session, signOut } = useAuthSession();
  const role = session?.simpleMember.role;
  const visibleGroups = menuGroups.filter(({ id }) =>
    (id !== "creator" || role === "CREATOR") && (id !== "admin" || role === "ADMIN"));

  return (
    <nav aria-label="마이페이지 메뉴" className="grid gap-4 rounded-2xl border border-border bg-card p-4">
      {visibleGroups.map(({ id, title, items }) => (
        <section key={id} aria-labelledby={`mypage-menu-${id}`} className="min-w-0 border-b border-border pb-3">
          <h2 id={`mypage-menu-${id}`} className="mb-2 text-xs font-bold text-muted-foreground">{title}</h2>
          <ul className="grid gap-1.5">
            {items.map(({ href, label }) => (
              <li key={href}>
                <MenuLink href={href} label={label} active={pathname === href || (id === "admin" && pathname.startsWith(`${href}/`))} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {role === "USER" && (
        <MenuLink href={CreatorApplicationPath} label="크리에이터 신청" active={pathname === CreatorApplicationPath} />
      )}
      <Dialog>
        <DialogTrigger asChild>
          <Button type="button" variant="ghost" className="min-h-10 justify-start rounded-lg px-3 py-2 font-sans text-sm font-bold text-muted-foreground sm:px-3">
            로그아웃
          </Button>
        </DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogTitle>로그아웃하시겠어요?</DialogTitle>
          <DialogDescription>마이페이지를 이용하려면 다시 로그인해야 합니다.</DialogDescription>
          <div className="flex justify-end gap-2">
            <DialogClose asChild><Button type="button" variant="outline">취소</Button></DialogClose>
            <Button type="button" onClick={signOut}>로그아웃</Button>
          </div>
        </DialogContent>
      </Dialog>
    </nav>
  );
};
