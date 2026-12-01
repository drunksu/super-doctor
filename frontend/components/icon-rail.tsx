"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/cn";

const NAV = [
  { href: "/consult", label: "问诊", icon: ChatIcon },
  { href: "/reports", label: "报告", icon: ReportIcon },
  { href: "/insights", label: "洞察", icon: InsightsIcon },
];

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/* Hand-drawn line icons, 24px grid, 1.6 stroke — the reference shell's language. */
function ChatIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4.5 5.5h15v10.5h-7l-4 3v-3h-4z" />
      <path d="M8.5 10.5h2l1.5-2.5 2 5 1.5-2.5h1" />
    </svg>
  );
}

function ReportIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M7 3.5h7l3.5 3.5v13.5H7z" />
      <path d="M13.5 3.5V7H17" />
      <path d="M9.8 11.5h4.4M9.8 15h4.4" />
    </svg>
  );
}

function InsightsIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5.5 19.5V12M12 19.5V5.5M18.5 19.5v-5" />
    </svg>
  );
}

function SettingsIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 7h8M16 7h4" />
      <circle cx="14" cy="7" r="2" />
      <path d="M4 12h3M11 12h9" />
      <circle cx="9" cy="12" r="2" />
      <path d="M4 17h9M17 17h3" />
      <circle cx="15" cy="17" r="2" />
    </svg>
  );
}

function AccountIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="8.6" r="3.2" />
      <path d="M5.6 19.6c1.5-3 3.8-4.6 6.4-4.6s4.9 1.6 6.4 4.6" />
    </svg>
  );
}

function RoundButton({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <Tooltip
      content={label}
      side="right"
      tone="dark"
      contentClassName="whitespace-nowrap"
    >
      <Link
        href={href}
        aria-label={label}
        className="relative grid size-8 place-items-center rounded-full border border-line bg-surface text-muted transition-colors hover:border-line-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
      >
        {children}
      </Link>
    </Tooltip>
  );
}

export function IconRail() {
  const pathname = usePathname() ?? "/consult";

  return (
    <>
      <aside
        className="hidden h-full w-14 shrink-0 flex-col items-center border-r border-line bg-canvas pb-5 pt-4 lg:flex"
        aria-label="主导航"
      >
        <Link
          href="/consult"
          aria-label="Super-Doctor 首页"
          className="mb-3.5 size-3 rounded-full bg-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 focus-visible:ring-offset-2"
        />

        <nav className="flex flex-col items-center gap-1.5">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "grid size-[34px] place-items-center rounded-[9px] transition-colors duration-150",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35",
                  active
                    ? "bg-brand-soft text-brand"
                    : "text-muted hover:text-ink",
                )}
              >
                <Icon className="size-[18px]" />
              </Link>
            );
          })}
        </nav>

        <div className="flex-1" />

        <div className="flex flex-col items-center gap-2">
          <RoundButton href="/settings" label="设置">
            <SettingsIcon className="size-4" />
          </RoundButton>
          <RoundButton href="/settings" label="账号">
            <AccountIcon className="size-4" />
          </RoundButton>
        </div>
      </aside>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex h-14 items-stretch justify-around border-t border-line bg-canvas px-2 lg:hidden"
        aria-label="移动端主导航"
      >
        {NAV.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-1 font-ui text-[12.5px]",
                active ? "text-brand" : "text-muted",
              )}
            >
              <Icon className="size-[18px]" />
              {item.label}
            </Link>
          );
        })}
        <Link
          href="/settings"
          aria-label="设置"
          aria-current={isActive(pathname, "/settings") ? "page" : undefined}
          className={cn(
            "flex flex-1 flex-col items-center justify-center gap-1 font-ui text-[12.5px]",
            isActive(pathname, "/settings") ? "text-brand" : "text-muted",
          )}
        >
          <SettingsIcon className="size-[18px]" />
          设置
        </Link>
      </nav>
    </>
  );
}
