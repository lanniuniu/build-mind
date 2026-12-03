export interface DashboardStats {
    totalBuilds: number;
    totalFavorites: number;
    agentRuns: number;
  }
  
  export interface RecentBuild {
    id: string;
    name: string;
    description: string;
    weaponName: string;
    updatedAt: string;
    status: "draft" | "published";
  }
  
  export interface FeaturedBuild {
    id: string;
    name: string;
    description: string;
    weaponName: string;
    authorName: string;
    favoriteCount: number;
    tags: string[];
  }