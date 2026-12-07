import { Link } from '@tanstack/react-router'
import { ArrowLeft, Construction } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  type ModuleGroup,
  moduleTitle,
} from '@/components/layout/data/sidebar-data'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'

type ComingSoonPageProps = {
  /** The group whose shell renders this page; it decides the way back. */
  group: ModuleGroup
  /** `$module` URL segment, resolved through the nav registry for its title. */
  module: string
}

/**
 * Placeholder for a module that has a URL but no page yet. Rendered inside the
 * group shell, so the sidebar stays put while only the content area changes.
 */
export function ComingSoonPage({ group, module }: ComingSoonPageProps) {
  const title = moduleTitle(group.id, module) ?? 'This module'

  return (
    <>
      <Header>
        <span className='text-sm font-medium text-muted-foreground'>
          {group.title}
        </span>
      </Header>
      <Main className='grid flex-1 place-items-center'>
        <Card className='w-full max-w-lg text-center'>
          <CardHeader className='items-center'>
            <div className='mb-2 rounded-full bg-muted p-3 text-muted-foreground'>
              <Construction className='size-6' aria-hidden='true' />
            </div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>
              This area is planned for the school management system and is not
              available yet.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant='outline' asChild>
              <Link to={group.to}>
                <ArrowLeft />
                Back to {group.title}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </Main>
    </>
  )
}
