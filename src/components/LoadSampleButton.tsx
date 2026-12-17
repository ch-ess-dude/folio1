import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { buildSampleData } from '@/lib/sample'
import { useFolio } from '@/state/useFolio'

/**
 * "Load sample data": fills Folio with two fictional preps over the last 14
 * days, then opens the Overview. Only shown while there is no data, so it
 * can never overwrite anything you entered.
 */
export function LoadSampleButton({
  variant = 'link',
  className,
  label = 'Load sample data',
  onDone,
}: {
  variant?: 'link' | 'outline' | 'ghost'
  className?: string
  label?: string
  onDone?: () => void
}) {
  const { data, replaceAll } = useFolio()
  const navigate = useNavigate()
  if (data.preps.length > 0) return null

  return (
    <Button
      type="button"
      variant={variant}
      className={className}
      onClick={() => {
        replaceAll(buildSampleData())
        onDone?.()
        toast('Sample data loaded. It’s fictional and stays in this browser; “Clear all” removes it.')
        navigate('/app')
      }}
    >
      {label}
    </Button>
  )
}
