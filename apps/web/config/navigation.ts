import {
  LayoutDashboard,
  Swords,
  Bot,
  Shield,
  Zap,
  Folder,
  Heart,
  Settings,
} from "lucide-react";

export const navigationGroups = [
  {
    title: "工作台",
    items: [
      {
        title: "首页",
        href: "/",
        icon: LayoutDashboard,
      },
      // 注意：正式开发时，Build 构筑和我的 Build 不应使用同一个 href。上面是导航示意，建议后续将它们分别定义为 /builds/explore 和 /builds/mine，避免导航重复。
      {
        title: "Build 构筑",
        href: "/builds",
        icon: Swords,
      },
      {
        title: "AI Agent",
        href: "/agent",
        icon: Bot,
      },
    ],
  },
  {
    title: "游戏资料库",
    items: [
      {
        title: "装备资料",
        href: "/database/equipment",
        icon: Shield,
      },
      {
        title: "技能资料",
        href: "/database/skills",
        icon: Zap,
      },
    ],
  },
  {
    title: "个人空间",
    items: [
      {
        title: "我的 Build",
        href: "/builds",
        icon: Folder,
      },
      {
        title: "我的收藏",
        href: "/favorites",
        icon: Heart,
      },
      {
        title: "设置",
        href: "/settings",
        icon: Settings,
      },
    ],
  },
];
