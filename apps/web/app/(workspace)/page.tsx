
import WelcomeSection from "@/components/dashboard/welcome-section";
import AgentPromptCard from "@/components/dashboard/agent-prompt-card";
import QuickStats from "@/components/dashboard/quick-stats";
import RecentBuilds from "@/components/dashboard/recent-builds";
import FeaturedBuilds from "@/components/dashboard/featured-builds";

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Welcome */}
      <WelcomeSection />

      {/* AI Agent */}
      <AgentPromptCard />

      {/* Statistics */}
      <QuickStats />

      {/* Recent Builds */}
      <RecentBuilds />

      {/* Featured Builds */}
      <FeaturedBuilds />
    </div>
  );
}
