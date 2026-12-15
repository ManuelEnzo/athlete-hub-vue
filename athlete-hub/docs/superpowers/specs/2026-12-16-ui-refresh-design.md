# Rinnovo UI di AthleteHub: tema, grafici, componenti, responsive

## Perché
L'app è in produzione e gli allenatori la usano da desktop e da telefono a bordo campo. Oggi ha il tema shadcn di base, tutto in grigio, e usa due librerie di grafici con colori scritti a mano (blu su blu, quindi le serie si confondono). Ci sono molte card, intestazioni e stati vuoti duplicati, e su mobile alcune pagine traboccano. L'utente vuole un look più curato, grafici migliori, componenti centralizzati e un sito responsive.

## Obiettivi
- Tema **"Sport tecnico"** (scelto dall'utente): primario blu-indaco deciso, accento lime per gli stati positivi, superfici leggermente fredde, card con bordo sottile e ombre lievi, cifre tabulari nelle tabelle e negli assi. Il tema scuro è blu-notte, non grigio.
- Una sola libreria di grafici, con wrapper condivisi che prendono palette, tooltip, legenda, stato vuoto, caricamento e dimensioni dal tema.
- Componenti riutilizzabili sotto `app/components/common/` al posto delle parti duplicate.
- Tutte le pagine di `app/pages` corrette a 375, 768 e 1280 px.

## Fuori perimetro
- La logica di autenticazione (`stores/auth.ts`, `middleware/auth.global.ts`, `api/client-optimized.ts`) non si tocca.
- L'AI Assistant resta disattivato.
- Non si aggiungono funzionalità e non si cambiano le chiamate API.
- I testi restano in i18n (it/en): ogni nuova stringa va in entrambe le lingue.

## Approcci considerati (grafici)
1. **Solo ApexCharts + wrapper `AppChart`** (scelto). È già usato in 8 viste su 11 e copre area, linea, barra, donut, radar e sparkline. Il wrapper genera le opzioni di base dal tema e si aggiorna quando si passa da chiaro a scuro. Le 3 viste Unovis passano ad ApexCharts e Unovis viene rimosso (bundle più leggero, un solo stile).
2. Solo Unovis (componenti chart di shadcn): più "nativo" per shadcn, ma richiederebbe di riscrivere 8 viste, alcune complesse (ACWR con soglie, radar dei test).
3. Tenere entrambi con un tema comune: due API da mantenere, e i tooltip non sarebbero mai identici.

## Decisioni
### Tema (`app/assets/css/tailwind.css`)
- Primario indaco: chiaro `oklch(0.51 0.21 268)`, scuro `oklch(0.66 0.18 268)`.
- Accento lime solo per le evidenze positive: `oklch(0.86 0.2 128)` con testo scuro.
- Superfici: chiaro sfondo `oklch(0.985 0.004 260)` con card bianche; scuro sfondo `oklch(0.16 0.025 265)`, card `oklch(0.2 0.028 265)`, chart surface `#141b2d`.
- Token di stato `--success`, `--warning`, `--danger` e `--info`, ciascuno con il suo `-foreground`, usati per badge, rischio ACWR e infortuni, sempre accompagnati da icona o etichetta.
- Raggio `0.75rem`. Ombre `--shadow-card` lievi in chiaro e assenti in scuro, dove si usa solo il bordo.
- Font: Inter per la UI e `tabular-nums` per tabelle, KPI e assi.
- Il selettore temi resta e si semplifica: le classi colore `color-*` vengono riallineate ai nuovi token.

### Palette dei grafici (validata con lo script `dataviz`)
I token `--chart-1` … `--chart-8` sono in ordine fisso e non vengono mai ciclati:
- chiaro: `#257de0 #f47230 #00b894 #f2a600 #ee7fac #008a17 #6a4ce2 #ec4647`
- scuro: `#338ced #e76624 #00a888 #d28e05 #e24d8b #0aac23 #9887ef #eb6263`

Sono stati validati sulle superfici `#ffffff` e `#141b2d`. In chiaro quattro colori hanno contrasto sotto 3:1, quindi servono una legenda o etichette visibili. Le zone di rischio ACWR usano i token di stato, non la palette delle serie. Non si usano grafici a doppio asse.

### Wrapper (`app/components/charts/`)
- `AppChart.vue` accetta `type`, `series`, `options` (aggiuntive), `height`, `loading` ed `empty`. Mostra uno scheletro durante il caricamento e `EmptyState` se non ci sono dati. Si adatta in larghezza al contenitore.
- `useChartTheme()` restituisce le opzioni ApexCharts di base: font, colori dei testi e della griglia, tooltip a tema, toolbar nascosta, linee da 2 px, legenda in alto.
- `SparklineChart.vue` serve per le card KPI.
- I CSS `!important` per i tooltip in modalità scura vengono eliminati.

### Componenti comuni (`app/components/common/`)
`PageHeader` (titolo, sottotitolo, slot azioni, che va a capo su mobile), `StatCard` (etichetta, valore, variazione, icona, sparkline facoltativa), `EmptyState`, `LoadingState`, `StatusBadge` (stato → token + icona), `ResponsiveTable` (scroll orizzontale su mobile, con slot per la vista a card), `FilterBar`, `ConfirmDialog`. Ogni pagina viene migrata senza cambiarne il comportamento.

### Responsive
Sidebar offcanvas su mobile (già prevista), griglie a 1, 2 o 4 colonne, dialog a tutta larghezza sotto 640 px con contenuto scorrevole, form a una colonna su mobile, tabelle in `ResponsiveTable`. Ogni pagina si verifica a 375, 768 e 1280 px, in tema chiaro e scuro.

## Lasciato a chi implementa
I valori esatti di spaziature e ombre, la scelta tra scroll e vista a card per ogni tabella, e quali pagine secondarie (landing, datapolicy, errori) richiedono solo ritocchi.

## Commit
Un commit per area: tema → wrapper e grafici → componenti → responsive. Ogni commit passa `vue-tsc` (senza errori oltre i circa 33 preesistenti) ed eslint. Niente push e niente deploy senza richiesta dell'utente.
