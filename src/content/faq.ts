import { formatPriceShort } from "@/lib/format";
import { shipping } from "./site";

/** Domande frequenti, divise per gruppi. Testo semplice: niente HTML. */
export const faq: { group: string; color: "giallo" | "rosa" | "azzurro" | "carta"; items: { q: string; a: string }[] }[] = [
  {
    group: "La box",
    color: "giallo",
    items: [
      {
        q: "Cos'è una Mistery Box?",
        a: "Una scatola a sorpresa con abbigliamento, accessori e gadget scelti dai negozi di San Marino. Sai quanto spendi, non sai cosa trovi. Il bello è quello.",
      },
      {
        q: "Cosa c'è dentro?",
        a: "Basic: 1 capo d'abbigliamento, 1 accessorio e 1 gadget. Big: 2 capi d'abbigliamento, 1 o più accessori e 1 o più gadget. Il contenuto preciso è la sorpresa: nella pagina della box trovi esempi di cosa può uscire, mai lo spoiler.",
      },
      {
        q: "Che differenza c'è tra Basic e Big?",
        a: "Nella Basic trovi 1 capo d'abbigliamento, 1 accessorio e 1 gadget. Nella Big trovi 2 capi d'abbigliamento, uno o più accessori e uno o più gadget.",
      },
      {
        q: "Posso scegliere la taglia?",
        a: "Sì: le box sono divise in uomo, donna e unisex, con taglie dalla XS alla XXL. I capi nella tua box saranno di quella taglia. Gli occhiali vanno bene per tutti.",
      },
      {
        q: "Posso regalarla?",
        a: "Certo. Al checkout metti l'indirizzo di chi la riceve e, se vuoi, scrivici una dedica nelle note.",
      },
    ],
  },
  {
    group: "I drop",
    color: "rosa",
    items: [
      {
        q: "Cos'è un drop?",
        a: "È l'uscita di una nuova serie di box: quantità limitata, data e ora annunciate prima. Quando finiscono, finiscono. Il drop dopo sarà diverso.",
      },
      {
        q: "Quando esce il prossimo?",
        a: "Data e ora le annunciamo prima su Instagram e a chi è iscritto alla nostra email. In home trovi il countdown.",
      },
      {
        q: "Quante box ci sono?",
        a: "Un numero limitato per ogni drop, diviso tra i tipi di box. Online e in negozio si pesca dallo stesso conteggio: i pezzi rimasti che vedi sul sito sono quelli veri.",
      },
      {
        q: "Posso comprarla in negozio?",
        a: "Sì, da Pepitos e da Mik Store a San Marino, finché ce ne sono. Oppure la compri online e la ritiri lì gratis.",
      },
      {
        q: "Ci sono offerte se ne prendo di più?",
        a: "Sì: prendendo 3 box dello stesso tipo paghi un prezzo speciale, per esempio 3 Basic a 50 € invece di 60 €. Le 3 box possono avere taglie diverse. Il prezzo per 3 lo trovi su ogni box.",
      },
    ],
  },
  {
    group: "Pagamento, spedizione e ritiro",
    color: "azzurro",
    items: [
      {
        q: "Come posso pagare?",
        a: "Con PayPal, anche con carta se PayPal te lo propone, oppure con bonifico bancario. Con PayPal l'ordine è confermato subito. Il bonifico va fatto entro 72 ore con il codice dell'ordine nella causale: i dati del conto li trovi dopo l'ordine e nell'email di conferma.",
      },
      {
        q: "Quanto costa la spedizione?",
        a: `Standard ${formatPriceShort(shipping.methods.standard.priceCents)}, Express ${formatPriceShort(shipping.methods.express.priceCents)}: stessi prezzi in Italia, San Marino e nel resto dell'Unione Europea. La Standard è gratis sopra ${formatPriceShort(shipping.freeStandardOverCents)}. Il ritiro in negozio è sempre gratis.`,
      },
      {
        q: "Quanto ci mette ad arrivare?",
        a: `Con la Standard di solito 72 ore, con l'Express 24/48 ore, da quando l'ordine è pagato e parte.`,
      },
      {
        q: "Spedite fuori dall'Unione Europea?",
        a: "Per ora no. Se sei fuori dall'UE scrivici: se le richieste crescono, ci organizziamo.",
      },
    ],
  },
  {
    group: "Cambi e resi",
    color: "carta",
    items: [
      {
        q: "Posso cambiare la taglia?",
        a: "No: dopo l'acquisto non facciamo cambi, per questo scegli bene tipo, taglia e vestibilità.",
      },
      {
        q: "Posso restituire la box?",
        a: "Una volta aperta no: è una sorpresa, e la sorpresa non si restituisce. Se l'hai comprata online e la box è ancora chiusa, mai aperta, hai 14 giorni per ripensarci: trovi come fare nella pagina Spedizioni e resi. Le box comprate in negozio non si possono cambiare né restituire.",
      },
      {
        q: "E se arriva rovinata?",
        a: "Fai una foto al pacco e al contenuto e scrivici entro 48 ore dalla consegna. Ci pensiamo noi.",
      },
    ],
  },
];
