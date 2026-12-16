import { Info } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

/**
 * The ⓘ button next to the footer storage line. It explains, in plain words,
 * that all data lives in this browser's localStorage and nowhere else.
 */
export function StorageInfo() {
  return (
    <Popover>
      <PopoverTrigger
        aria-label="Where is my data stored?"
        className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <Info className="size-4" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent className="w-80 text-sm leading-relaxed">
        <p className="font-medium">Your data stays in this browser</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-4 text-muted-foreground">
          <li>Everything you log is saved in this browser’s local storage. No server, no account, nothing is sent anywhere.</li>
          <li>It survives refresh and restart, but only on this device and browser. Your phone and laptop keep separate data.</li>
          <li>Clearing browser data, or using a private window, starts empty. That’s expected.</li>
          <li>The host (Vercel) only serves the app’s files. It never sees your entries.</li>
        </ul>
      </PopoverContent>
    </Popover>
  )
}
