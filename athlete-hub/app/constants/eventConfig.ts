export interface EventStyle {
  color: string
  border: string
  bg: string
  dot: string
  text?: string
  icon?: any
}

export const EVENT_CONFIG: Record<string, EventStyle> = {
  Strength: { color: 'red', border: 'border-chart-8', bg: 'bg-chart-8/10', dot: 'bg-chart-8', text: 'text-foreground' },
  Endurance: { color: 'green', border: 'border-chart-6', bg: 'bg-chart-6/10', dot: 'bg-chart-6', text: 'text-foreground' },
  Test: { color: 'purple', border: 'border-chart-7', bg: 'bg-chart-7/10', dot: 'bg-chart-7', text: 'text-foreground' },
  Recovery: { color: 'yellow', border: 'border-chart-4', bg: 'bg-chart-4/10', dot: 'bg-chart-4', text: 'text-foreground' },
  Checkup: { color: 'blue', border: 'border-chart-1', bg: 'bg-chart-1/10', dot: 'bg-chart-1', text: 'text-foreground' },
  Conditioning: { color: 'orange', border: 'border-chart-2', bg: 'bg-chart-2/10', dot: 'bg-chart-2', text: 'text-foreground' },
  Match: { color: 'black', border: 'border-foreground/60', bg: 'bg-muted-foreground/10', dot: 'bg-foreground', text: 'text-foreground' },
  Technical: { color: 'teal', border: 'border-chart-3', bg: 'bg-chart-3/10', dot: 'bg-chart-3', text: 'text-foreground' },
}

export const EVENT_TYPES = Object.keys(EVENT_CONFIG)
