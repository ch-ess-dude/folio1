import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { useFolio } from '@/state/useFolio'

/**
 * "Clear all": wipes every prep and session from this browser.
 * You must type "clear" to enable the button, so it can't happen by accident.
 * (No window.confirm(): it's ugly and blocks the page.)
 */
export function ClearAllDialog() {
  const { clearAll } = useFolio()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')

  function handleClear() {
    clearAll()
    setOpen(false)
    toast('Everything was cleared from this browser.')
    navigate('/app')
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        setTyped('')
      }}
    >
      <DialogTrigger asChild>
        <button className="min-h-11 text-left text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-destructive hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Clear all data
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Clear everything?</DialogTitle>
          <DialogDescription>
            This deletes every prep, subject, chapter and session stored in this browser. It can’t be undone.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor="confirm-clear">Type “clear” to confirm</Label>
          <Input
            id="confirm-clear"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            className="bg-destructive text-primary-foreground hover:bg-destructive/90"
            disabled={typed.trim().toLowerCase() !== 'clear'}
            onClick={handleClear}
          >
            Clear all
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
