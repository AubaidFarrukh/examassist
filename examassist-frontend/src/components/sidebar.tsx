/** @format */

import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  GraduationCap,
  Home,
  Users,
  Camera,
  Trophy,
  TrendingUp,
  Settings,
  CreditCard,
  LogOut,
  Brain,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

export default function Sidebar({ isOpen, onToggle }: SidebarProps) {
  const [location] = useLocation();
  const { user } = useAuth();

  const navigation = [
    {
      name: "Overview",
      items: [
        { name: "Dashboard", href: "/", icon: Home },
        { name: "Leaderboard", href: "/leaderboard", icon: Trophy },
      ],
    },
    {
      name: "Earn Money",
      items: [
        { name: "Submit Content", href: "/content", icon: Camera },
        { name: "Referrals", href: "/referrals", icon: Users },
      ],
    },
    {
      name: "Account",
      items: [{ name: "Fund Account", href: "/payment", icon: CreditCard }],
    },
    {
      name: "Admin",
      items: [
        { name: "Admin Panel", href: "/admin", icon: Settings },
        { name: "AI Dashboard", href: "/ai-dashboard", icon: Brain },
      ],
    },
  ];

  const isActive = (href: string) => {
    if (href === "/") {
      return location === "/";
    }
    return location.startsWith(href);
  };

  const handleLogout = () => {
    const backendUrl = import.meta.env.VITE_API_URL;
    window.location.href = `${backendUrl}/api/logout`;
  };

  return (
    <aside
      className={cn(
        "w-64 bg-white shadow-lg border-r border-slate-200 fixed h-full z-30 lg:fixed lg:translate-x-0 transform transition-transform duration-200 ease-in-out",
        isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}
    >
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <GraduationCap className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">ExamAssist AI</h1>
              <p className="text-sm text-slate-500">Referral System</p>
            </div>
          </div>
          {/* Close button for mobile */}
          <button
            onClick={() => onToggle()}
            className="lg:hidden p-1 rounded-md hover:bg-slate-100"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>

      <nav className="mt-6 px-4 overflow-y-auto flex-1">
        <div className="space-y-6">
          {navigation.map((section) => (
            <div key={section.name}>
              <h3 className="px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                {section.name}
              </h3>
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.name}>
                      <Link
                        href={item.href}
                        className={cn(
                          "flex items-center space-x-3 px-4 py-2.5 rounded-lg transition-colors",
                          isActive(item.href)
                            ? "bg-primary text-white"
                            : "text-slate-600 hover:bg-slate-100"
                        )}
                        onClick={() => {
                          // Close mobile menu when link is clicked
                          if (window.innerWidth < 1024) {
                            onToggle();
                          }
                        }}
                      >
                        <Icon size={18} />
                        <span className="text-sm font-medium">{item.name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <div className="absolute bottom-0 w-full p-4 border-t border-slate-200 bg-white">
        <div className="flex items-center space-x-3 mb-3">
          <Avatar>
            <AvatarImage src={user?.profileImageUrl} />
            <AvatarFallback>
              {user?.firstName?.[0]}
              {user?.lastName?.[0]}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-slate-900 truncate">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-sm text-slate-500 truncate">{user?.email}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start text-slate-600 hover:text-slate-900 hover:bg-slate-100"
          onClick={handleLogout}
        >
          <LogOut size={16} className="mr-2" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
}
