import { Link, type LinkProps } from '@tanstack/react-router'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

export type ModuleTab = { label: string; to: NonNullable<LinkProps['to']> }

type ModuleTabsProps = {
  /** The tab of the page being rendered; it must be one of `tabs`. */
  value: ModuleTab['to']
  tabs: ModuleTab[]
}

/**
 * Tab strip for a sidebar entry that is backed by two resources (academic
 * years/terms, classes/class years, courses/offerings). Every tab is a real
 * route, so the URL stays the only tab state: deep links, reloads and
 * back/forward all land on the right page with its own `page`/`size`/`sort`.
 */
export function ModuleTabs({ value, tabs }: ModuleTabsProps) {
  return (
    <Tabs value={value}>
      <TabsList>
        {tabs.map((tab) => (
          <TabsTrigger key={tab.to} value={tab.to} asChild>
            <Link to={tab.to}>{tab.label}</Link>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
