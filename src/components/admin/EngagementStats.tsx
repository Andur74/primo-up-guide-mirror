import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useVideos } from "@/hooks/useVideos";
import { formatViewCount } from "@/hooks/useViews";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { Eye, Heart, Video, TrendingUp } from "lucide-react";

const COLORS = ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--muted))"];

const EngagementStats = () => {
  const { videos, isLoading } = useVideos();

  const stats = useMemo(() => {
    if (!videos.length) return null;

    const stories = videos.filter((v) => v.type === "story");
    const reels = videos.filter((v) => v.type === "reel");

    const totalViews = videos.reduce((sum, v) => sum + ((v as any).views_count || 0), 0);
    const totalLikes = videos.reduce((sum, v) => sum + v.likes_count, 0);

    // Top performing videos
    const topByViews = [...videos]
      .sort((a, b) => ((b as any).views_count || 0) - ((a as any).views_count || 0))
      .slice(0, 5);

    const topByLikes = [...videos]
      .sort((a, b) => b.likes_count - a.likes_count)
      .slice(0, 5);

    // Content distribution
    const contentDistribution = [
      { name: "Stories", value: stories.length, color: "hsl(var(--primary))" },
      { name: "Video", value: reels.length, color: "hsl(var(--accent))" },
    ];

    // Engagement by type
    const engagementByType = [
      {
        name: "Stories",
        views: stories.reduce((sum, v) => sum + ((v as any).views_count || 0), 0),
        likes: stories.reduce((sum, v) => sum + v.likes_count, 0),
      },
      {
        name: "Video",
        views: reels.reduce((sum, v) => sum + ((v as any).views_count || 0), 0),
        likes: reels.reduce((sum, v) => sum + v.likes_count, 0),
      },
    ];

    // Daily uploads (last 7 days)
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      date.setHours(0, 0, 0, 0);
      return date;
    });

    const uploadsByDay = last7Days.map((day) => {
      const nextDay = new Date(day);
      nextDay.setDate(nextDay.getDate() + 1);

      const count = videos.filter((v) => {
        const created = new Date(v.created_at);
        return created >= day && created < nextDay;
      }).length;

      return {
        name: day.toLocaleDateString("it-IT", { weekday: "short" }),
        uploads: count,
      };
    });

    return {
      totalVideos: videos.length,
      totalStories: stories.length,
      totalReels: reels.length,
      totalViews,
      totalLikes,
      topByViews,
      topByLikes,
      contentDistribution,
      engagementByType,
      uploadsByDay,
      avgViewsPerVideo: videos.length ? Math.round(totalViews / videos.length) : 0,
      avgLikesPerVideo: videos.length ? Math.round(totalLikes / videos.length) : 0,
    };
  }, [videos]);

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="h-20 bg-muted animate-pulse rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!stats) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>Nessun dato disponibile. Aggiungi video per vedere le statistiche.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Contenuti Totali</CardTitle>
            <Video className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalVideos}</div>
            <p className="text-xs text-muted-foreground">
              {stats.totalStories} stories · {stats.totalReels} video
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Visualizzazioni Totali</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatViewCount(stats.totalViews)}</div>
            <p className="text-xs text-muted-foreground">
              ~{stats.avgViewsPerVideo} per contenuto
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Like Totali</CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatViewCount(stats.totalLikes)}</div>
            <p className="text-xs text-muted-foreground">
              ~{stats.avgLikesPerVideo} per contenuto
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Engagement Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.totalViews
                ? ((stats.totalLikes / stats.totalViews) * 100).toFixed(1)
                : 0}
              %
            </div>
            <p className="text-xs text-muted-foreground">Like / Views</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Engagement by Type */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Engagement per Tipo</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={stats.engagementByType}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="name" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Legend />
                <Bar dataKey="views" fill="hsl(var(--primary))" name="Views" radius={[4, 4, 0, 0]} />
                <Bar dataKey="likes" fill="hsl(var(--accent))" name="Likes" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Content Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Distribuzione Contenuti</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={stats.contentDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {stats.contentDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Uploads Over Time */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Upload Ultimi 7 Giorni</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={stats.uploadsByDay}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="name" className="text-xs" />
              <YAxis className="text-xs" allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                }}
              />
              <Line
                type="monotone"
                dataKey="uploads"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={{ fill: "hsl(var(--primary))", strokeWidth: 2 }}
                name="Upload"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Top Performers */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Top by Views */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Eye className="w-4 h-4" />
              Top per Visualizzazioni
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.topByViews.map((video, i) => (
                <div key={video.id} className="flex items-center gap-3">
                  <span className="text-lg font-bold text-muted-foreground w-6">
                    {i + 1}.
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{video.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {video.author || "PrimoUp"}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">
                    {formatViewCount((video as any).views_count || 0)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top by Likes */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Heart className="w-4 h-4" />
              Top per Like
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.topByLikes.map((video, i) => (
                <div key={video.id} className="flex items-center gap-3">
                  <span className="text-lg font-bold text-muted-foreground w-6">
                    {i + 1}.
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{video.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {video.author || "PrimoUp"}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">
                    {formatViewCount(video.likes_count)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default EngagementStats;
