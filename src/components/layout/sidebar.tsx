"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  FilePlus,
  Settings,
  Scale,
  BookOpen,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navSections = [
  {
    label: "Contract Review",
    items: [
      { href: "/bundles", label: "Playbook", icon: BookOpen },
      { href: "/review", label: "Review Contract", icon: Upload },
    ],
  },
  {
    label: "Documents",
    items: [
      { href: "/documents", label: "All Documents", icon: FileText },
      { href: "/generate", label: "Generate NDA", icon: FilePlus },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-30 flex h-screen w-60 flex-col border-r bg-slate-900 text-white">
      <div className="flex h-16 items-center gap-2 border-b border-slate-700 px-6">
        <Scale className="h-6 w-6 text-blue-400" />
        <div>
          <h1 className="text-sm font-bold">Counsel</h1>
          <p className="text-xs text-slate-400">Legal Command Center</p>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {navSections.map((section) => (
          <div key={section.label} className="mb-6">
            <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              {section.label}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-slate-800 text-white"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    )}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-slate-700 px-6 py-4">
        <p className="text-xs text-slate-500">&copy; 2026 Counsel</p>
      </div>
    </aside>
  );
}
