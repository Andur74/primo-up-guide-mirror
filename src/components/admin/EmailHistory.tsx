import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Mail, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import { useNewsletterSends } from '@/hooks/useNewsletterSends';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

const EmailHistory: React.FC = () => {
  const { newsletters, isLoading } = useNewsletterSends();

  const getStatusBadge = (status: string, sentCount: number, failedCount: number) => {
    switch (status) {
      case 'completed':
        return (
          <Badge variant="default" className="bg-green-500">
            <CheckCircle className="h-3 w-3 mr-1" />
            Completato
          </Badge>
        );
      case 'partial':
        return (
          <Badge variant="default" className="bg-yellow-500">
            <AlertCircle className="h-3 w-3 mr-1" />
            Parziale
          </Badge>
        );
      case 'sending':
        return (
          <Badge variant="default" className="bg-blue-500">
            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            In corso
          </Badge>
        );
      case 'failed':
        return (
          <Badge variant="destructive">
            <XCircle className="h-3 w-3 mr-1" />
            Fallito
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary">
            <Clock className="h-3 w-3 mr-1" />
            {status}
          </Badge>
        );
    }
  };

  const getFilterLabel = (filter: string) => {
    switch (filter) {
      case 'all':
        return 'Tutti gli utenti';
      case 'future_migration':
        return 'Migrazione futura';
      case 'manual':
        return 'Selezione manuale';
      default:
        return filter;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!newsletters || newsletters.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Mail className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground text-center">
            Nessuna newsletter inviata ancora.
          </p>
          <p className="text-sm text-muted-foreground text-center mt-1">
            Le newsletter inviate appariranno qui.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Stats
  const totalSent = newsletters.reduce((acc, n) => acc + n.sent_count, 0);
  const totalFailed = newsletters.reduce((acc, n) => acc + n.failed_count, 0);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Newsletter Inviate</CardDescription>
            <CardTitle className="text-2xl">{newsletters.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Email Inviate</CardDescription>
            <CardTitle className="text-2xl text-green-600">{totalSent}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Email Fallite</CardDescription>
            <CardTitle className="text-2xl text-red-600">{totalFailed}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* History Table */}
      <Card>
        <CardHeader>
          <CardTitle>Storico Invii</CardTitle>
          <CardDescription>
            Elenco di tutte le newsletter inviate
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Oggetto</TableHead>
                <TableHead>Destinatari</TableHead>
                <TableHead>Inviate</TableHead>
                <TableHead>Stato</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {newsletters.map(newsletter => (
                <TableRow key={newsletter.id}>
                  <TableCell className="whitespace-nowrap">
                    {format(new Date(newsletter.created_at), 'd MMM yyyy HH:mm', { locale: it })}
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate">
                    {newsletter.subject}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {getFilterLabel(newsletter.recipient_filter)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-green-600">{newsletter.sent_count}</span>
                    {newsletter.failed_count > 0 && (
                      <span className="text-red-600 ml-1">
                        / {newsletter.failed_count} ✗
                      </span>
                    )}
                    <span className="text-muted-foreground ml-1">
                      di {newsletter.recipient_count}
                    </span>
                  </TableCell>
                  <TableCell>
                    {getStatusBadge(newsletter.status, newsletter.sent_count, newsletter.failed_count)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default EmailHistory;
