import { useAuth } from '@/contexts/AuthContext';
import { differenceInDays, format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import { Calendar, MapPin, Clock, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';

const UserDashboard = () => {
  const { profile, role, clinics, isHQ, isAdmin } = useAuth();
  
  const firstName = profile?.first_name || 'Utente';
  
  // Sort clinics by migration date
  const sortedClinics = [...clinics].sort((a, b) => 
    new Date(a.migration_date).getTime() - new Date(b.migration_date).getTime()
  );

  const getUrgencyColor = (daysRemaining: number) => {
    if (daysRemaining <= 0) return 'bg-success text-success-foreground';
    if (daysRemaining <= 7) return 'bg-destructive text-destructive-foreground';
    if (daysRemaining <= 30) return 'bg-warning text-warning-foreground';
    return 'bg-primary text-primary-foreground';
  };

  const getUrgencyBorder = (daysRemaining: number) => {
    if (daysRemaining <= 0) return 'border-success/50';
    if (daysRemaining <= 7) return 'border-destructive/50';
    if (daysRemaining <= 30) return 'border-warning/50';
    return 'border-primary/50';
  };

  // Single clinic view (ASO/REC)
  if (clinics.length === 1) {
    const clinic = clinics[0];
    const migrationDate = parseISO(clinic.migration_date);
    const today = new Date();
    const daysRemaining = differenceInDays(migrationDate, today);
    const isPast = daysRemaining <= 0;

    return (
      <Card className={cn(
        "overflow-hidden border",
        getUrgencyBorder(daysRemaining)
      )}>
        <CardContent className="py-3 px-4">
          <div className="flex items-center gap-4">
            {/* Countdown compatto */}
            <div className={cn(
              "flex-shrink-0 w-14 h-14 rounded-xl flex flex-col items-center justify-center",
              getUrgencyColor(daysRemaining)
            )}>
              {isPast ? (
                <span className="text-2xl">🎉</span>
              ) : (
                <>
                  <span className="text-xl font-bold leading-none">{daysRemaining}</span>
                  <span className="text-[10px] opacity-80">giorni</span>
                </>
              )}
            </div>
            
            {/* Info clinica */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <h3 className="font-semibold text-sm truncate">{clinic.name}</h3>
                {clinic.area && (
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                    {clinic.area}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {format(migrationDate, "d MMMM yyyy", { locale: it })}
              </p>
              {isPast && (
                <p className="text-xs text-success mt-0.5">✅ Migrazione completata</p>
              )}
            </div>
            
            {/* Link dettagli */}
            <Link to="/my-clinic" className="flex-shrink-0">
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </Link>
          </div>
          
          {!isPast && daysRemaining <= 7 && (
            <Link to="/my-clinic">
              <div className="mt-3 p-2 bg-destructive/10 rounded-lg text-center">
                <p className="text-xs text-destructive font-medium">
                  ⚠️ Verifica i passaggi pre-migrazione
                </p>
              </div>
            </Link>
          )}
        </CardContent>
      </Card>
    );
  }

  // Multiple clinics view (CM/AM)
  if (clinics.length > 1) {
    const nextMigration = sortedClinics.find(c => 
      differenceInDays(parseISO(c.migration_date), new Date()) > 0
    );

    return (
      <div className="space-y-4">
        {/* Summary card */}
        <Card className="bg-gradient-to-r from-primary/10 to-secondary/10">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Le tue cliniche</p>
                <p className="text-2xl font-bold">{clinics.length} cliniche</p>
              </div>
              {nextMigration && (
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Prossima migrazione</p>
                  <p className="font-semibold">{nextMigration.name}</p>
                  <p className="text-sm text-primary">
                    {differenceInDays(parseISO(nextMigration.migration_date), new Date())} giorni
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Clinic list */}
        <div className="space-y-2">
          {sortedClinics.map((clinic) => {
            const migrationDate = parseISO(clinic.migration_date);
            const daysRemaining = differenceInDays(migrationDate, new Date());
            const isPast = daysRemaining <= 0;

            return (
              <Link key={clinic.id} to={`/my-clinic?clinic=${encodeURIComponent(clinic.name)}`}>
                <Card 
                  className={cn(
                    "transition-all hover:shadow-md cursor-pointer hover:border-primary/50",
                    isPast && "opacity-60"
                  )}
                >
                  <CardContent className="py-3 px-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold",
                          getUrgencyColor(daysRemaining)
                        )}>
                          {isPast ? '✓' : daysRemaining}
                        </div>
                        <div>
                          <p className="font-medium">{clinic.name}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {format(migrationDate, "d MMM yyyy", { locale: it })}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {clinic.area && (
                          <Badge variant="outline" className="text-xs">
                            {clinic.area}
                          </Badge>
                        )}
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    );
  }

  // HQ/Admin view - no specific clinics
  if (isHQ || isAdmin) {
    return (
      <Card className="bg-gradient-to-r from-primary/5 to-secondary/5 border">
        <CardContent className="py-3 px-4">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0 w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <span className="text-lg">🏢</span>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm">
                {isAdmin ? 'Pannello Amministratore' : 'Sede Centrale'}
              </h3>
              <p className="text-xs text-muted-foreground">
                Overview completa delle migrazioni
              </p>
            </div>
            {isAdmin && (
              <Link to="/admin" className="flex items-center gap-1 text-primary text-sm font-medium hover:underline">
                Admin
                <ChevronRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Default - no clinics assigned yet
  return (
    <Card>
      <CardContent className="py-6 text-center">
        <div className="text-4xl mb-3">📋</div>
        <p className="text-muted-foreground">
          Nessuna clinica associata al tuo profilo.
        </p>
      </CardContent>
    </Card>
  );
};

export default UserDashboard;
