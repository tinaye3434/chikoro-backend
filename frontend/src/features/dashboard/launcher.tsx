import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { moduleGroups, navByGroup } from '@/components/layout/data/sidebar-data'
import { Main } from '@/components/layout/main'

/**
 * `/` — the group launcher: one card per group, each opening that group's
 * dashboard, which is where the sidebar appears. Static copy only, so the
 * landing page never waits on the API.
 */
export function GroupLauncher() {
  return (
    <Main className='flex-1'>
      <div className='mb-6 space-y-1'>
        <h1 className='text-2xl font-bold tracking-tight'>School Management</h1>
        <p className='text-muted-foreground'>
          Pick a group to open its workspace. Every page lives under its
          group&apos;s sidebar.
        </p>
      </div>

      <div className='grid gap-4 sm:grid-cols-2'>
        {moduleGroups.map((group) => {
          const moduleCount = navByGroup[group.id].reduce(
            (total, section) => total + section.items.length,
            0
          )
          return (
            <Link
              key={group.id}
              to={group.to}
              className='group rounded-xl focus-visible:outline-none'
            >
              <Card className='h-full transition-colors group-hover:border-primary/60 group-hover:bg-accent/40'>
                <CardHeader>
                  <div className='mb-1 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary'>
                    <group.icon className='size-5' aria-hidden='true' />
                  </div>
                  <CardTitle className='flex items-center gap-2'>
                    {group.title}
                    <ArrowRight
                      className='size-4 text-muted-foreground transition-transform group-hover:translate-x-1'
                      aria-hidden='true'
                    />
                  </CardTitle>
                  <CardDescription>{group.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className='text-sm text-muted-foreground'>
                    {moduleCount} {moduleCount === 1 ? 'area' : 'areas'}
                  </p>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>
    </Main>
  )
}
