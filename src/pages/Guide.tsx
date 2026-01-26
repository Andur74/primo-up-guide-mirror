import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Play, BookOpen, HelpCircle, Shield, Users, GraduationCap, Stethoscope } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import TutorialList from "@/components/tutorials/TutorialList";
import MedicoTutorialList from "@/components/tutorials/MedicoTutorialList";
import CourseList from "@/components/courses/CourseList";
import logoPCA from "@/assets/logo-pca.png";

// FAQ items for Egoless 2026 program
const faqItems = [
  {
    id: "faq-1",
    question: "Cos'è Egoless 2026?",
    answer:
      "Egoless 2026 è un programma di formazione commerciale di 5 mesi (Feb-Giu) per Clinic Manager, focalizzato su tecniche di vendita efficaci.",
  },
  {
    id: "faq-2",
    question: "Come funzionano i KPI?",
    answer:
      "I KPI misurano Ticket Fatturato e Accept PV. Il punteggio è calcolato con media mobile a 5 mesi: 70% Ticket + 30% Accept.",
  },
  {
    id: "faq-3",
    question: "Cosa sono i Role Play?",
    answer:
      "Sessioni pratiche di simulazione vendita con tutor, per applicare le tecniche apprese nei materiali formativi.",
  },
  {
    id: "faq-4",
    question: "Come accedo ai materiali?",
    answer:
      "I materiali formativi sono disponibili nella sezione 'Materiali' dell'app, organizzati per tema mensile.",
  },
  {
    id: "faq-5",
    question: "Chi è il mio tutor?",
    answer:
      "Ogni gruppo Egoless ha un tutor assegnato che coordina i role play e fornisce supporto durante il programma.",
  },
  {
    id: "faq-6",
    question: "A chi mi rivolgo per supporto?",
    answer:
      "Per qualsiasi dubbio puoi contattare il tuo tutor o l'Area Manager. Usa la sezione Messaggi per comunicazioni dirette.",
  },
];

const infoSections = [
  {
    id: "why",
    icon: Shield,
    title: "Perché Primo Up",
    content:
      "Primo Up rappresenta l'evoluzione del gestionale per le cliniche dentali. Un sistema moderno, integrato e sicuro che vi accompagnerà verso una gestione più efficiente della vostra attività.",
  },
  {
    id: "identity",
    icon: Users,
    title: "La tua identità DES",
    content:
      "Nonostante il cambiamento di gestionale, la tua identità come clinica DES rimane intatta. Primo Up è stato progettato per valorizzare e preservare ciò che vi rende unici.",
  },
  {
    id: "training",
    icon: BookOpen,
    title: "Formazione e supporto",
    content:
      "Un team dedicato di tutor vi accompagnerà in tutto il percorso. Formazione personalizzata, supporto continuo e materiali didattici sempre disponibili.",
  },
];

const Guide = () => {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState("tutorials");
  const [selectedTutorialId, setSelectedTutorialId] = useState<string | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string | undefined>(undefined);

  // Handle URL params for deep linking
  useEffect(() => {
    const tab = searchParams.get("tab");
    const tutorialId = searchParams.get("tutorial");
    const faqId = searchParams.get("faq");

    if (tab && ["tutorials", "medico", "courses", "info", "faq"].includes(tab)) {
      setActiveTab(tab);
    }

    if (tutorialId) {
      setSelectedTutorialId(tutorialId);
    }

    if (faqId) {
      // Find the index of the FAQ item
      const faqIndex = faqItems.findIndex((f) => f.id === faqId);
      if (faqIndex >= 0) {
        setOpenFaqId(`item-${faqIndex}`);
      }
    }
  }, [searchParams]);

  return (
    <div className="p-4 max-w-lg mx-auto">
      {/* Logo PCA prominente */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex justify-center mb-6"
      >
        <div className="bg-white rounded-2xl p-6 shadow-lg border border-border/30">
          <img 
            src={logoPCA} 
            alt="Primo Caredent Academy" 
            className="h-20 w-auto object-contain"
          />
        </div>
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-2xl font-display text-foreground mb-6 text-center"
      >
        Guida
      </motion.h1>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="tutorials" className="flex items-center gap-1 px-2">
            <Play className="h-4 w-4" />
            <span className="hidden sm:inline text-xs">Tutorial</span>
          </TabsTrigger>
          <TabsTrigger value="medico" className="flex items-center gap-1 px-2">
            <Stethoscope className="h-4 w-4" />
            <span className="hidden sm:inline text-xs">Medici</span>
          </TabsTrigger>
          <TabsTrigger value="courses" className="flex items-center gap-1 px-2">
            <GraduationCap className="h-4 w-4" />
            <span className="hidden sm:inline text-xs">Corsi</span>
          </TabsTrigger>
          <TabsTrigger value="info" className="flex items-center gap-1 px-2">
            <BookOpen className="h-4 w-4" />
            <span className="hidden sm:inline text-xs">Info</span>
          </TabsTrigger>
          <TabsTrigger value="faq" className="flex items-center gap-1 px-2">
            <HelpCircle className="h-4 w-4" />
            <span className="hidden sm:inline text-xs">FAQ</span>
          </TabsTrigger>
        </TabsList>

        {/* Tutorial Tab */}
        <TabsContent value="tutorials" className="mt-6">
          <TutorialList initialSelectedId={activeTab === "tutorials" ? selectedTutorialId : null} />
        </TabsContent>

        {/* Medico Tutorial Tab */}
        <TabsContent value="medico" className="mt-6">
          <MedicoTutorialList initialSelectedId={activeTab === "medico" ? selectedTutorialId : null} />
        </TabsContent>

        {/* Courses Tab */}
        <TabsContent value="courses" className="mt-6">
          <CourseList />
        </TabsContent>

        {/* Info Tab */}
        <TabsContent value="info" className="mt-6 space-y-4">
          {infoSections.map((section, index) => {
            const Icon = section.icon;
            return (
              <motion.div
                key={section.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="p-5 bg-card rounded-xl shadow-md border border-border/50"
              >
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-primary/10 rounded-xl shrink-0">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg text-foreground mb-2">
                      {section.title}
                    </h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {section.content}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </TabsContent>

        {/* FAQ Tab */}
        <TabsContent value="faq" className="mt-6">
          <Accordion type="single" collapsible value={openFaqId} onValueChange={setOpenFaqId} className="space-y-3">
            {faqItems.map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <AccordionItem
                  value={`item-${index}`}
                  className="border-0 rounded-xl px-4 bg-card shadow-sm"
                >
                  <AccordionTrigger className="text-left hover:no-underline py-4 text-sm">
                    <span className="font-medium text-foreground pr-4">
                      {item.question}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 text-muted-foreground text-sm leading-relaxed">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              </motion.div>
            ))}
          </Accordion>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Guide;
