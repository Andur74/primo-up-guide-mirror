import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, HardDrive, Download, ExternalLink, X, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useStorageStats } from "@/hooks/useStorageStats";
import { useVideos } from "@/hooks/useVideos";
import { supabase } from "@/integrations/supabase/client";

const StorageAlert = () => {
  const { stats, isLoading, refetch } = useStorageStats();
  const { videos } = useVideos("reel");
  const [dismissed, setDismissed] = useState(false);

  // Reset dismissed state when stats change significantly
  useEffect(() => {
    if (stats?.isCritical) {
      setDismissed(false);
    }
  }, [stats?.isCritical]);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="h-24 bg-muted animate-pulse rounded" />
        </CardContent>
      </Card>
    );
  }

  if (!stats) {
    return null;
  }

  const formatSize = (mb: number) => {
    if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
    return `${mb.toFixed(1)} MB`;
  };

  // Get largest videos for optimization suggestions
  const largestVideos = [...videos]
    .filter(v => v.video_url && !v.video_url.includes("youtube.com"))
    .sort((a, b) => {
      // We don't have exact file sizes, but we can suggest based on views/likes ratio
      const aScore = (a.likes_count || 0) / Math.max(1, (a as any).views_count || 1);
      const bScore = (b.likes_count || 0) / Math.max(1, (b as any).views_count || 1);
      return aScore - bScore; // Lower engagement = candidate for archival
    })
    .slice(0, 5);

  return (
    <div className="space-y-4">
      {/* Storage Overview Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <HardDrive className="w-4 h-4" />
            Storage Utilizzato
          </CardTitle>
          <Button variant="ghost" size="icon" onClick={refetch}>
            <RefreshCw className="w-4 h-4" />
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Progress bar */}
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">
                  {formatSize(stats.totalSizeMB)} di {formatSize(stats.limitMB)}
                </span>
                <span className={`font-semibold ${
                  stats.isCritical ? "text-destructive" : 
                  stats.isNearLimit ? "text-warning" : 
                  "text-success"
                }`}>
                  {stats.usagePercent.toFixed(1)}%
                </span>
              </div>
              <Progress 
                value={Math.min(stats.usagePercent, 100)} 
                className={`h-3 ${
                  stats.isCritical ? "[&>div]:bg-destructive" : 
                  stats.isNearLimit ? "[&>div]:bg-warning" : ""
                }`}
              />
            </div>

            {/* Breakdown */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-muted-foreground">Video</p>
                <p className="font-semibold">{formatSize(stats.videosSizeMB)}</p>
                <p className="text-xs text-muted-foreground">{stats.videosCount} file</p>
              </div>
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-muted-foreground">Thumbnail</p>
                <p className="font-semibold">{formatSize(stats.thumbnailsSizeMB)}</p>
                <p className="text-xs text-muted-foreground">{stats.thumbnailsCount} file</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Warning Alert */}
      <AnimatePresence>
        {(stats.isNearLimit || stats.isCritical) && !dismissed && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <Alert variant={stats.isCritical ? "destructive" : "default"} className={`${
              stats.isCritical ? "border-destructive bg-destructive/10" : "border-warning bg-warning/10"
            }`}>
              <AlertTriangle className={`h-4 w-4 ${stats.isCritical ? "text-destructive" : "text-warning"}`} />
              <AlertTitle className="flex items-center justify-between">
                <span>{stats.isCritical ? "⚠️ Storage Critico!" : "⚡ Storage in esaurimento"}</span>
                {!stats.isCritical && (
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setDismissed(true)}>
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </AlertTitle>
              <AlertDescription className="mt-2 space-y-3">
                <p>
                  {stats.isCritical 
                    ? "Lo storage è quasi pieno! I nuovi upload potrebbero fallire."
                    : "Lo storage sta raggiungendo il limite. Considera di archiviare alcuni video."
                  }
                </p>
                
                <div className="p-3 bg-card rounded-lg border space-y-2">
                  <p className="font-medium text-sm">💡 Suggerimento per liberare spazio:</p>
                  <ol className="text-sm space-y-1 list-decimal list-inside text-muted-foreground">
                    <li>Scarica i video meno popolari</li>
                    <li>Caricali su YouTube (gratuito)</li>
                    <li>Aggiorna il video in Primo Up con l'embed YouTube</li>
                    <li>Elimina il file originale dallo storage</li>
                  </ol>
                  <p className="text-xs text-muted-foreground italic mt-2">
                    ⚠️ Nota: I like associati andranno persi se elimini il video originale
                  </p>
                </div>
              </AlertDescription>
            </Alert>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Videos to consider archiving */}
      {(stats.isNearLimit || stats.isCritical) && largestVideos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Download className="w-4 h-4" />
              Video candidati per archiviazione
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Questi video hanno un rapporto engagement/visualizzazioni più basso e potrebbero essere archiviati su YouTube.
            </p>
            <div className="space-y-2">
              {largestVideos.map((video) => (
                <div key={video.id} className="flex items-center gap-3 p-2 bg-muted/50 rounded-lg">
                  {video.thumbnail_url && (
                    <img 
                      src={video.thumbnail_url} 
                      alt="" 
                      className="w-12 h-12 rounded object-cover"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{video.title}</p>
                    <p className="text-xs text-muted-foreground">
                      ❤️ {video.likes_count} like · 👁 {(video as any).views_count || 0} views
                    </p>
                  </div>
                  <a 
                    href={video.video_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-2 hover:bg-muted rounded-lg transition-colors"
                  >
                    <Download className="w-4 h-4 text-muted-foreground" />
                  </a>
                </div>
              ))}
            </div>
            
            <div className="mt-4 p-3 bg-primary/5 rounded-lg border border-primary/20">
              <div className="flex items-center gap-2 text-sm">
                <ExternalLink className="w-4 h-4 text-primary" />
                <a 
                  href="https://studio.youtube.com" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-primary hover:underline font-medium"
                >
                  Vai a YouTube Studio per caricare
                </a>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default StorageAlert;
