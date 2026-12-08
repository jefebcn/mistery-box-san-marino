import { formatPriceShort } from "@/lib/format";
import { quantityDiscounts, shipping } from "./site";

/** Domande frequenti, divise per gruppi. Testo semplice: niente HTML. */
export const faq: { group: string; color: "giallo" | "rosa" | "azzurro" | "carta"; items: { q: string; a: string }[] }[] = [
  {
    group: "La box",
    color: "giallo",
    items: [
      {
        q: "Cos'è una Mistery Box?",
        a: "Una scatola a sorpresa con occhiali e streetwear scelti dai negozi di San Marino. Sai quanto spendi, non sai cosa trovi. Il bello è quello.",
      },
      {
        q: "Cosa c'è dentro?",
        a: "Occhiali da sole o da vista, capi streetwear e accessori. Il contenuto preciso è la sorpresa: nella pagina della box trovi esempi di cosa può uscire, mai lo spoiler.",
      },
      {
        q: "Che differenza c'è tra Base, Plus e Premium?",
        a: "Base contiene 1 pezzo a sorpresa. Plus contiene 1 pezzo di livello più alto e un accessorio. Premium contiene 2 pezzi oppure 1 pezzo grosso. Più sali, più la box è piena.",
      },
      {
        q: "Posso scegliere la taglia?",
        a: "Sì: scegli taglia (dalla S alla XL) e vestibilità uomo o donna. Se nella tua box esce un capo, sarà di quella taglia. Gli occhiali vanno bene per tutti.",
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
        a: "Data e ora le annunciamo prima su Instagram e TikTok e a chi è iscritto alla nostra email. In home trovi il countdown.",
      },
      {
        q: "Quante box ci sono?",
        a: "Un numero limitato per ogni drop, diviso tra Base, Plus e Premium. Online e in negozio si pesca dallo stesso conteggio: i pezzi rimasti che vedi sul sito sono quelli veri.",
      },
      {
        q: "Posso comprarla in negozio?",
        a: "Sì, da Pepitos e da Mik Store a San Marino, finché ce ne sono. Oppure la compri online e la ritiri lì gratis.",
      },
      {
        q: "Ci sono sconti se ne prendo di più?",
        a: quantityDiscounts
          .slice()
          .reverse()
          .map((d) => `${d.minQty === 2 ? "Con 2 box" : `Da ${d.minQty} box in su`} hai il ${d.percent}% di sconto`)
          .join(", ") + " sul totale. Puoi mischiare i livelli.",
      },
    ],
  },
  {
    group: "Spedizione e ritiro",
    color: "azzurro",
    items: [
      {
        q: "Quanto costa la spedizione?",
        a: `Italia e San Marino ${formatPriceShort(shipping.zones.IT.priceCents)}, resto dell'Unione Europea ${formatPriceShort(shipping.zones.EU.priceCents)}. Gratis sopra ${formatPriceShort(shipping.freeOverCents)}. Il ritiro in negozio è sempre gratis.`,
      },
      {
        q: "Quanto ci mette ad arrivare?",
        a: `Di solito ${shipping.days} dalla conferma dell'ordine.`,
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
        q: "E se la taglia non va?",
        a: "Scrivici entro 14 giorni dalla consegna. Se il capo è nuovo e con le etichette, proviamo a cambiartelo con un'altra taglia, se disponibile.",
      },
      {
        q: "Posso restituire la box?",
        a: "Sì: per gli acquisti online hai 14 giorni per ripensarci. Trovi come fare nella pagina Spedizioni e resi.",
      },
      {
        q: "E se arriva rovinata?",
        a: "Fai una foto al pacco e al contenuto e scrivici entro 48 ore dalla consegna. Ci pensiamo noi.",
      },
    ],
  },
];
