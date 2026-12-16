export interface EventStyle {
  color: string
  border: string
  bg: string
  dot: string
  icon?: any
}

export const EVENT_CONFIG: Record<string, EventStyle> = {
  Strength: { color: 'red', border: 'border-danger/30', bg: 'bg-danger/10', dot: 'bg-danger' },
  Endurance: { color: 'green', border: 'border-success/30', bg: 'bg-success/10', dot: 'bg-success' },
  Test: { color: 'purple', border: 'border-primary/30', bg: 'bg-primary/10', dot: 'bg-primary' },
  Recovery: { color: 'yellow', border: 'border-warning/30', bg: 'bg-warning/10', dot: 'bg-warning' },
  Checkup: { color: 'blue', border: 'border-info/30', bg: 'bg-info/10', dot: 'bg-info' },
  Conditioning: { color: 'orange', border: 'border-warning/30', bg: 'bg-warning/10', dot: 'bg-warning' },
  Match: { color: 'black', border: 'border-black', bg: 'bg-muted-foreground/10', dot: 'bg-black' },
  Technical: { color: 'teal', border: 'border-teal-500', bg: 'bg-teal-500/10', dot: 'bg-teal-500' },
}

export const EVENT_TYPES = Object.keys(EVENT_CONFIG)
