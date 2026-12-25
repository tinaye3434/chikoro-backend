import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'

type ComparisonDatum = { label: string; value: number }

/** The section's text rows provide full labels and accessible exact values. */
export function CountBarChart({ data }: { data: ComparisonDatum[] }) {
  if (!data.some((row) => row.value > 0)) return null

  return (
    <div
      aria-hidden='true'
      className='mb-3 min-w-0 rounded-lg bg-muted/40 px-2 py-1'
    >
      <ResponsiveContainer
        width='100%'
        height={Math.max(80, data.length * 24 + 22)}
      >
        <BarChart
          data={data}
          layout='vertical'
          margin={{ top: 6, right: 6, bottom: 0, left: 0 }}
          accessibilityLayer={false}
        >
          <XAxis
            type='number'
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
          />
          <YAxis
            type='category'
            dataKey='label'
            width={100}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
            tickFormatter={shortenLabel}
          />
          <Bar
            dataKey='value'
            fill='var(--primary)'
            radius={[0, 4, 4, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function shortenLabel(value: string) {
  return value.length > 16 ? `${value.slice(0, 15)}…` : value
}
