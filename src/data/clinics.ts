export interface Clinic {
  clinic: string;
  date: string;
}

export const clinics: Clinic[] = [
  { clinic: "Oddone DeS", date: "12-gen" },
  { clinic: "Cellini DeS", date: "16-gen" },
  { clinic: "Carasco DeS", date: "19-gen" },
  { clinic: "Rozzano DeS", date: "20-gen" },
  { clinic: "Manerbio DeS", date: "21-gen" },
  { clinic: "San Giuseppe DeS", date: "23-gen" },
  { clinic: "Gemelli DeS", date: "02-feb" },
  { clinic: "Cassano DeS", date: "04-feb" },
  { clinic: "Castellanza DeS", date: "06-feb" },
  { clinic: "Reggio DeS", date: "09-feb" },
  { clinic: "Portogruaro DeS", date: "11-feb" },
  { clinic: "Carrara NP", date: "13-feb" },
  { clinic: "Massa NP", date: "16-feb" },
  { clinic: "Viareggio NP", date: "18-feb" },
  { clinic: "Sarzana NP", date: "20-feb" },
  { clinic: "Livorno NP", date: "02-mar" },
  { clinic: "Lucca NP", date: "03-mar" },
  { clinic: "Pistoia NP", date: "05-mar" },
  { clinic: "Prato NP", date: "06-mar" },
  { clinic: "Incisa Valdarno NP", date: "09-mar" },
  { clinic: "Santa Croce NP", date: "10-mar" },
  { clinic: "Scandicci NP", date: "12-mar" },
  { clinic: "Sesto Fiorentino NP", date: "13-mar" },
  { clinic: "Firenze Gramsci NP", date: "16-mar" },
  { clinic: "Firenze Novoli NP", date: "18-mar" },
  { clinic: "MM Castellanza DeS", date: "24-mar" },
  { clinic: "Lainate DeS", date: "30-mar" },
  { clinic: "Murat DeS", date: "01-apr" },
  { clinic: "Cornaredo DeS", date: "03-apr" },
  { clinic: "Camozzi DeS", date: "13-apr" },
  { clinic: "Gessate", date: "15-apr" },
  { clinic: "Buscate DeS", date: "17-apr" },
  { clinic: "Static DeS", date: "20-apr" },
  { clinic: "Arese DeS", date: "22-apr" },
  { clinic: "Lecco DeS", date: "04-mag" },
  { clinic: "Lazzate DeS", date: "06-mag" },
];

export const getSortedClinics = () => {
  return [...clinics].sort((a, b) => a.clinic.localeCompare(b.clinic, 'it'));
};
