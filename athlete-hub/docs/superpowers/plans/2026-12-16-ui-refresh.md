# Rinnovo UI di AthleteHub: piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Introdurre il tema "Sport tecnico", grafici ApexCharts tutti costruiti su wrapper comuni, componenti condivisi e pagine responsive.

**Architecture:** Il lavoro procede in quattro fasi. I token CSS vivono in `tailwind.css`. I grafici passano tutti da `components/charts/AppChart.vue`, che riceve le opzioni base da `useChartTheme()`. I componenti di pagina condivisi stanno in `components/common/`. Infine le pagine vengono riviste una per una ai tre breakpoint.

**Tech Stack:** Nuxt 4 SPA, Tailwind v4, shadcn-vue (reka-ui), ApexCharts 5 con vue3-apexcharts, vue-i18n.

**Spec:** `docs/superpowers/specs/2026-12-16-ui-refresh-design.md`

## Global Constraints
- Non modificare `app/stores/auth.ts`, `app/middleware/auth.global.ts` e `app/api/client-optimized.ts`.
- L'AI Assistant resta `disabled: true` in `app/constants/menus.ts`.
- Ogni nuova stringa va in `i18n/locales` sia in it sia in en; niente testi fissi nel codice.
- `npx vue-tsc --noEmit`: il numero di errori non deve superare la baseline registrata prima del Task 1. `npx eslint <file toccati>`: zero errori nuovi.
- Niente push e niente deploy.
- Palette dei grafici in ordine fisso:
  - chiaro: `#257de0 #f47230 #00b894 #f2a600 #ee7fac #008a17 #6a4ce2 #ec4647`
  - scuro: `#338ced #e76624 #00a888 #d28e05 #e24d8b #0aac23 #9887ef #eb6263`
- Niente grafici a doppio asse. Gli stati usano i token `--success`, `--warning`, `--danger` e `--info` e mostrano sempre un'icona o un'etichetta.
- Il progetto non ha test unitari: la verifica di ogni task si fa con typecheck, lint e controllo nel browser (`pnpm dev`) a 375, 768 e 1280 px, in tema chiaro e scuro.

## Review Focus
1. Cambio tema chiaro/scuro con un grafico già disegnato: assi, griglia e tooltip devono aggiornarsi senza ricaricare la pagina. Verifica nel Task 2.
2. Grafico senza dati (atleta nuovo, nessun RPE o sonno): deve comparire `EmptyState`, non un riquadro vuoto o un errore. Verifica nei Task 2 e 3.
3. Larghezza 375 px con nomi atleta lunghi e selettori nell'header: nessuno scroll orizzontale della pagina. Verifica nei Task 4 e 5.
4. Tabelle con molte colonne su mobile: devono scorrere dentro il proprio contenitore, non spingere fuori il layout. Verifica nel Task 5.
5. I temi colore salvati nel cookie `app_settings` (es. `color-blue`) non devono rompere i nuovi token. Verifica nel Task 1.

---

### Task 0: Baseline
- [ ] Salva il numero di errori di `npx vue-tsc --noEmit` e l'output di `npx eslint app` nello scratchpad. Sono il riferimento per tutti i task.

### Task 1: Tema "Sport tecnico"
**Files:**
- Modify: `app/assets/css/tailwind.css`, blocchi `:root` e `.dark` e i CSS dei tooltip alla fine del file
- Modify: `app/assets/css/themes.css`, classi `color-*`
- Modify: `nuxt.config.ts`, fonts
- Modify: `app/constants/themes.ts`, valore di `default`

**Interfaces — Produces:** le variabili CSS `--chart-1..8`, `--success`, `--warning`, `--danger` e `--info`, ciascuna con il suo `-foreground`, `--chart-grid`, `--chart-axis` e `--shadow-card`. Le utility Tailwind corrispondenti (`bg-success`, `text-danger`, `text-chart-3`…) sono registrate in `@theme inline`.

- [ ] Sostituisci i token chiaro/scuro con i valori della spec:
  - primario indaco `oklch(0.51 0.21 268)` in chiaro e `oklch(0.66 0.18 268)` in scuro;
  - accento lime `oklch(0.86 0.2 128)`;
  - sfondo chiaro `oklch(0.985 0.004 260)`, sfondo scuro `oklch(0.16 0.025 265)`, card scure `oklch(0.2 0.028 265)`;
  - raggio `0.75rem`;
  - `--chart-1..8` con la palette dei vincoli globali.
- [ ] Aggiungi gli stati con questi valori: success `#0aac23`, warning `#fbb315` con testo scuro, danger `#dc3c3d`, info `#257de0`. Aggiungi anche griglia e assi: chiaro `#e7e7e7` / `#c2c2c2`, scuro `oklch(1 0 0 / 8%)` / `oklch(1 0 0 / 20%)`.
- [ ] Imposta Inter come `--font-sans` (caricato da `@nuxt/fonts`) e aggiungi l'utility `tabular-nums` a `td` e a `.tabular`.
- [ ] Ricalibra le classi `color-*` in `themes.css` perché cambino solo primary e ring, non le superfici, e verifica che una classe `color-blue` attiva non generi errori (Review Focus 5).
- [ ] Togli gli override `!important` dei tooltip ApexCharts in modalità scura: ora li gestisce il Task 2.
- [ ] Verifica: dashboard e dettaglio atleta in chiaro e in scuro a 1280 px; typecheck e lint nei limiti.
- [ ] Commit `style(tema): tema Sport tecnico con token di stato e palette grafici`.

### Task 2: Wrapper dei grafici
**Files:**
- Create: `app/composables/useChartTheme.ts`
- Create: `app/components/charts/AppChart.vue`
- Create: `app/components/charts/SparklineChart.vue`
- Create: `app/components/common/EmptyState.vue`, usato già qui

**Interfaces — Produces:**
- `useChartTheme(): { palette: ComputedRef<string[]>, status: ComputedRef<{success,warning,danger,info: string}>, baseOptions: ComputedRef<ApexOptions>, isDark: ComputedRef<boolean> }`. Legge le variabili CSS con `getComputedStyle(document.documentElement)` e le ricalcola quando cambia `useColorMode().value`.
- `<AppChart type series options? height=260 loading? empty-title? empty-description? />`. Unisce `baseOptions` e `options` con `defu` (le opzioni passate dal chiamante hanno la precedenza). Se `loading` è vero mostra `Skeleton`. Se nessuna serie contiene punti mostra `EmptyState`. Carica VueApexCharts in modo asincrono e usa `:key` legato a `isDark` per ridisegnare il grafico al cambio di tema.
- `<SparklineChart :data="number[]" :color? height=48 />`
- `<EmptyState :icon? title description? >` con slot `action`.

- [ ] `baseOptions` contiene:
  - `chart`: fontFamily dal tema, toolbar nascosta, animazioni brevi, sfondo trasparente;
  - `colors`: la palette;
  - `grid`: `borderColor` = `--chart-grid`, `strokeDashArray: 3`;
  - `stroke`: larghezza 2 e `curve: 'smooth'`;
  - `xaxis` e `yaxis`: etichette in `--muted-foreground`, assi in `--chart-axis`;
  - `tooltip.theme` = `isDark ? 'dark' : 'light'`;
  - `legend`: in alto a sinistra, marker 8 px;
  - `dataLabels` disattivati;
  - `responsive`: sotto 640 px legenda in basso e font più piccolo.
- [ ] Le chiavi i18n `charts.empty.title` e `charts.empty.description` vanno in it ed en.
- [ ] Verifica: una pagina di prova temporanea, da non committare, con tre `AppChart` (con dati, vuoto, in caricamento). Cambia tema e controlla che assi e tooltip si aggiornino (Review Focus 1 e 2).
- [ ] Commit `feat(grafici): wrapper AppChart, SparklineChart e useChartTheme`.

### Task 3: Migrazione dei grafici
**Files (Modify):**
- `athelete/AthleteDetail.vue`, righe 100-210 e 449-673: ACWR, sparkline, metriche, previsione
- `rpedetails/RpeDetailsCmp.vue`
- `sleep/SleepTrendChart.vue`, `sleep/SleepDistributionChart.vue`
- `athletemeasurements/AthletesMeasurements.vue`
- `pages/test-comparison.vue`, `pages/calendar/test-comparison.vue`
- `dashboard/WorkloadChartWidget.vue`, `WorkloadAnalysisWidget.vue`, `TeamComparisonWidget.vue`, `DashboardLayout.vue`, `MetricCard.vue`
- `settings/DisplayForm.vue`, `pages/landingpage.vue`: da Unovis a AppChart

**Interfaces — Consumes:** `AppChart`, `SparklineChart`, `useChartTheme().status` dal Task 2.

- [ ] In ogni file sostituisci `VueApexCharts` con `<AppChart>`. Togli dalle opzioni locali tutto quello che ora sta in `baseOptions` (colors, grid, font, toolbar) e tieni solo ciò che è specifico del grafico: annotazioni, assi con unità, tipo di serie.
- [ ] ACWR: le bande 0.8-1.3 e >1.5 diventano `annotations.yaxis` con `status.success` e `status.danger` a bassa opacità, con etichetta testuale.
- [ ] Unovis: `MetricCard` usa `SparklineChart`. `DisplayForm` e landing usano `AppChart type="bar"`. Poi elimina `components/ui/chart*`, se non ha più riferimenti, e le dipendenze `@unovis/ts` e `@unovis/vue`, controllando prima con `grep -r unovis app`.
- [ ] Il blocco CSS `.ah-tooltip` va rimosso se non è più usato.
- [ ] Verifica: ogni vista elencata, con dati e senza dati, in chiaro e in scuro; typecheck e lint.
- [ ] Commit `refactor(grafici): tutte le viste su AppChart, rimosso Unovis`.

### Task 4: Componenti comuni
**Files:**
- Create in `app/components/common/`: `PageHeader.vue`, `StatCard.vue`, `StatusBadge.vue`, `LoadingState.vue`, `AthleteSelect.vue`, `ResponsiveTable.vue`, `ConfirmDialog.vue`
- Modify: `pages/{agenda,athletemanagement,injuriesmanager,sleephistory,testmanagement,athletemeasurements,athletedetails,test-comparison,monitoraggio-calcoli}.vue`, `dashboard/MetricCard.vue` (che diventa un adattatore di StatCard o viene sostituito), `sleep/SleepKpiCards.vue` e gli stati vuoti e di caricamento trovati con `grep "border-dashed border-muted-foreground/20"` e `grep animate-spin`.

**Interfaces — Produces:**
- `<PageHeader :icon="Component" :title :description? >` con slot `actions`. Mantiene lo stile sticky attuale. Su mobile titolo e azioni vanno a capo (`flex-wrap`) e il padding è `px-4 md:px-6`.
- `<StatCard :label :value :icon? :delta? :delta-positive? :spark?="number[]" />`, con il valore in `tabular-nums`.
- `<StatusBadge :status="'success'|'warning'|'danger'|'info'|'neutral'" :label :icon? />`
- `<LoadingState :label? />` e `<AthleteSelect v-model="number|null" :athletes :loading? class? />`, che sostituisce le Select duplicate in injuriesmanager, sleephistory e athletedetails.
- `<ResponsiveTable>`: un wrapper `overflow-x-auto` con `min-w` sul contenuto e lo slot `mobile` che, se presente, viene mostrato sotto `md` al posto della tabella.
- `<ConfirmDialog v-model:open :title :description :confirm-label :destructive? @confirm />`, costruito su `AlertDialog`.

- [ ] Crea i componenti, poi migra le pagine una alla volta mantenendo le stesse chiavi i18n. Rimuovi i fallback in italiano scritti nel codice (`|| 'Gestisci…'`) solo se la chiave esiste in entrambe le lingue; altrimenti aggiungi la chiave.
- [ ] Sostituisci i dialog di conferma eliminazione in AthleteManagement, InjuryManagement e TestManagmentComp con `ConfirmDialog` dove la struttura è la stessa.
- [ ] Verifica: ogni pagina migrata deve apparire e comportarsi come prima a 1280 px; typecheck e lint.
- [ ] Commit `refactor(ui): componenti comuni per header, KPI, stati e selettore atleta`.

### Task 5: Responsive
**Files:** tutte le pagine in `app/pages` e i loro componenti principali; `components/ui/dialog/DialogContent.vue` per larghezza e altezza massime su mobile.

- [ ] Per ogni pagina, apri `pnpm dev` a 375, 768 e 1280 px. Misura lo scroll orizzontale con `document.documentElement.scrollWidth > innerWidth` e correggi:
  - griglie fisse: `grid-cols-1 sm:grid-cols-2 xl:grid-cols-4`;
  - larghezze fisse (`w-52` → `w-full sm:w-52`);
  - tabelle dentro `ResponsiveTable`;
  - `DialogContent`: `max-h-[90dvh] overflow-y-auto w-[calc(100vw-2rem)] sm:max-w-lg`;
  - form a una colonna sotto `sm`.
- [ ] Evita il doppio padding tra layout (`p-4 lg:p-6`) e `PageHeader`: l'header usa margini negativi oppure il layout lo lascia a filo. La scelta è di chi implementa, purché sia coerente.
- [ ] Controlla la sidebar su mobile (offcanvas, chiusura al cambio di route), agenda, kanban e mail, che sono i layout più larghi.
- [ ] Verifica: in nessuna pagina c'è scroll orizzontale ai 3 breakpoint (Review Focus 3 e 4); typecheck e lint.
- [ ] Commit `fix(responsive): pagine verificate a 375/768/1280 px`.

### Task 6: Verifica finale
- [ ] Giro completo in chiaro e in scuro: login, dashboard, dettaglio atleta, RPE, sonno, misurazioni, test, infortuni e impostazioni del tema.
- [ ] Revisione dell'intero branch con superpowers:requesting-code-review.
- [ ] Riepilogo all'utente con l'elenco dei commit. Niente push.
