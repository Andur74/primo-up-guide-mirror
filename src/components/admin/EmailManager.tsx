import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Mail, FileEdit, Send, History, AlertTriangle } from 'lucide-react';
import TemplateEditor from './TemplateEditor';
import NewsletterComposer from './NewsletterComposer';
import EmailHistory from './EmailHistory';
import MigrationReminderManager from './MigrationReminderManager';

const EmailManager: React.FC = () => {
  const [activeTab, setActiveTab] = useState('templates');

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Gestione Email
          </CardTitle>
          <CardDescription>
            Modifica template automatici, componi newsletter, invia promemoria e visualizza lo storico invii
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="templates" className="flex items-center gap-2">
                <FileEdit className="h-4 w-4" />
                Template
              </TabsTrigger>
              <TabsTrigger value="newsletter" className="flex items-center gap-2">
                <Send className="h-4 w-4" />
                Newsletter
              </TabsTrigger>
              <TabsTrigger value="migration" className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                Migrazione
              </TabsTrigger>
              <TabsTrigger value="history" className="flex items-center gap-2">
                <History className="h-4 w-4" />
                Storico
              </TabsTrigger>
            </TabsList>

            <TabsContent value="templates" className="mt-6">
              <TemplateEditor />
            </TabsContent>

            <TabsContent value="newsletter" className="mt-6">
              <NewsletterComposer />
            </TabsContent>

            <TabsContent value="migration" className="mt-6">
              <MigrationReminderManager />
            </TabsContent>

            <TabsContent value="history" className="mt-6">
              <EmailHistory />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default EmailManager;
