import { motion } from "framer-motion";
import { Phone, Mail, Ticket, BookOpen, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import ticketHelpImage from "@/assets/ticket-help.png";

const phoneSupport = [
  {
    role: "REC e CM",
    name: "Maurizio Fabi",
    phone: "3489304752",
    phoneDisplay: "348 930 4752",
    email: "m.fabi@dentisalute.it",
  },
  {
    role: "ASO",
    name: "Nicoletta Mari",
    phone: "3314184259",
    phoneDisplay: "331 418 4259",
    email: "n.mari@dentisalute.it",
  },
  {
    role: "Cliniche Nicola Paoleschi",
    name: "Nicola Biondi",
    phone: "3711388851",
    phoneDisplay: "371 138 8851",
    email: "n.biondi@dentisalute.it",
  },
];

const Support = () => {
  return (
    <div className="p-4 max-w-lg mx-auto space-y-6 pb-24">
      <motion.h1
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-2xl font-display text-foreground mb-6 text-center"
      >
        Supporto
      </motion.h1>

      {/* Banner: Check FAQ and Tutorials first */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="border-0 shadow-md bg-gradient-to-br from-primary/10 to-secondary/10">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-primary/20 rounded-lg shrink-0">
                <BookOpen className="h-5 w-5 text-primary" />
              </div>
              <div className="space-y-2">
                <p className="font-medium text-foreground">
                  Prima di contattare il supporto
                </p>
                <p className="text-sm text-muted-foreground">
                  Consulta le FAQ e i tutorial per trovare rapidamente una soluzione al tuo problema.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/faq">Vai alle FAQ</Link>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/guide">Vai ai Tutorial</Link>
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Technical Support - Ticket */}
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
          Supporto Tecnico
        </h2>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Dialog>
            <DialogTrigger asChild>
              <Card className="border-0 shadow-md cursor-pointer hover:shadow-lg transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-xl shrink-0">
                      <Ticket className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                    </div>
                    <div className="space-y-2">
                      <p className="font-medium text-foreground">
                        Problemi tecnici o informatici
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Apri un ticket direttamente da PrimoUP.{" "}
                        <span className="text-primary font-medium underline">
                          Clicca qui per vedere come fare.
                        </span>
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Come aprire un ticket</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <p className="text-muted-foreground">
                  In alto a destra, cliccate sull'icona con il punto interrogativo
                </p>
                <img
                  src={ticketHelpImage}
                  alt="Come aprire un ticket in PrimoUP"
                  className="w-full rounded-lg border shadow-sm"
                />
              </div>
            </DialogContent>
          </Dialog>
        </motion.div>
      </section>

      {/* Phone Support */}
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
          Supporto sul funzionamento di Primo UP
        </h2>
        {phoneSupport.map((contact, index) => (
          <motion.div
            key={contact.name}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + index * 0.1 }}
          >
            <Card className="border-0 shadow-md">
              <CardContent className="p-4 space-y-3">
                <div>
                  <p className="text-xs font-medium text-primary uppercase tracking-wide">
                    {contact.role}
                  </p>
                  <p className="font-semibold text-foreground text-lg">
                    {contact.name}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="default"
                    size="sm"
                    asChild
                    className="flex-1 min-w-[120px]"
                  >
                    <a href={`tel:${contact.phone}`}>
                      <Phone className="h-4 w-4 mr-2" />
                      {contact.phoneDisplay}
                    </a>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="flex-1 min-w-[120px]"
                  >
                    <a href={`mailto:${contact.email}`}>
                      <Mail className="h-4 w-4 mr-2" />
                      Email
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </section>

      {/* Area Manager note */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <Card className="border-0 shadow-sm bg-muted/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-muted-foreground shrink-0" />
              <p className="text-sm text-muted-foreground">
                Puoi anche contattare il tuo <span className="font-medium text-foreground">Area Manager</span> per ricevere assistenza.
              </p>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default Support;
