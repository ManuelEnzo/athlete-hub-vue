import type { NavMenu, NavMenuItems } from '~/types/nav'

/** Nota: title/heading sono chiavi i18n (nav.*), tradotte dove vengono renderizzate. */
export const navMenu: NavMenu[] = [
  {
    heading: 'nav.groups.ai',
    items: [
      {
        title: 'nav.items.aiAssistant',
        icon: 'i-lucide-bot',
        link: '/ai-chat',
        // Assistente AI disattivato (anche lato API: AiRouter:Enabled=false)
        disabled: true,
      },
    ],
  },
  {
    heading: 'nav.groups.general',
    items: [
      {
        title: 'nav.items.home',
        icon: 'i-lucide-home',
        link: '/',
      },
      {
        title: 'nav.items.agenda',
        icon: 'i-lucide-calendar-range',
        link: '/agenda',
      },
      {
        title: 'nav.items.athletes',
        icon: 'i-lucide-users',
        children: [
          {
            title: 'nav.items.management',
            icon: 'i-lucide-user-plus',
            link: '/athletemanagement',
          },
          {
            title: 'nav.items.measurements',
            icon: 'i-lucide-ruler',
            link: '/athletemeasurements',
          },
          {
            title: 'nav.items.details',
            icon: 'i-lucide-biceps-flexed',
            link: '/athletedetails',
          },
        ],
      },
    ],
  },
  {
    heading: 'nav.groups.rpe',
    items: [
      {
        title: 'nav.items.rpeMonitoring',
        icon: 'i-lucide-mail-search',
        link: '/email',
      },
      {
        title: 'nav.items.rpeSubmissions',
        icon: 'i-lucide-bar-chart-2',
        link: '/rpedetails',
      },
    ],
  },
  {
    heading: 'nav.groups.monitoring',
    items: [
      {
        title: 'nav.items.injuriesLog',
        icon: 'i-lucide-heart-pulse',
        link: '/injuriesmanager',
      },
      {
        title: 'nav.items.sleepHistory',
        icon: 'i-lucide-moon',
        link: '/sleephistory',
      },
      {
        title: 'nav.items.tests',
        icon: 'i-lucide-clipboard-list',
        children: [
          {
            title: 'nav.items.testSettings',
            icon: 'i-lucide-settings-2',
            link: '/testmanagement',
          },
          {
            title: 'nav.items.testComparison',
            icon: 'i-lucide-bar-chart-2',
            link: '/test-comparison',
          },
        ],
      },
    ],
  },
]

/** Nota: title/heading sono chiavi i18n (nav.*), tradotte dove vengono renderizzate. */
export const navMenuBottom: NavMenuItems = [
  {
    title: 'nav.items.formulas',
    icon: 'i-lucide-book-open',
    link: '/monitoraggio-calcoli',
  },
  {
    title: 'nav.items.feedback',
    icon: 'i-lucide-send',
    link: 'mailto:athletehub.sport@gmail.com',
  },
]
