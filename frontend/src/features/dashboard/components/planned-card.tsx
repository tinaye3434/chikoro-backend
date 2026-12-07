import { Link } from '@tanstack/react-router'
import { ArrowRight, type LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { type ModuleGroupId } from '@/components/layout/data/sidebar-data'

type PlannedCardProps = {
  title: string
  description: string
  icon: LucideIcon
  /** Group that owns the module, so the link stays inside its shell. */
  group: ModuleGroupId
  /** `$module` segment, e.g. `invoices` for `/finance/invoices`. */
  slug: string
}

/**
 * A module whose URL exists but whose page is still a `ComingSoonPage`. It
 * links through instead of inventing data for a screen that is not built.
 */
export function PlannedCard({
  title,
  description,
  icon: Icon,
  group,
  slug,
}: PlannedCardProps) {
  return (
    <Card className='flex h-full flex-col'>
      <CardHeader>
        <div className='mb-1 flex items-center justify-between gap-2'>
          <Icon className='size-5 text-muted-foreground' aria-hidden='true' />
          <Badge variant='secondary'>Planned</Badge>
        </div>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className='mt-auto'>
        <Button variant='outline' size='sm' asChild>
          <Link to={`/${group}/$module`} params={{ module: slug }}>
            Preview
            <ArrowRight />
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}
